package eventhub

import (
	"context"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/Azure/azure-sdk-for-go/sdk/azcore"
	"github.com/Azure/azure-sdk-for-go/sdk/azcore/to"
	"github.com/Azure/azure-sdk-for-go/sdk/messaging/azeventhubs/v2"
	"github.com/pkg/errors"
	"github.com/target/goalert/util/log"
)

// ReceiveBatch is how many events are asked for at a time.
const ReceiveBatch = 100

// Consumer runs a Processor over an Event Hub, handing each event to a
// Handler until it is shut down.
type Consumer struct {
	h    *Handler
	cc   *azeventhubs.ConsumerClient
	proc *azeventhubs.Processor

	// startAtEarliest is where an uncheckpointed partition begins.
	startAtEarliest bool

	mx    sync.Mutex
	done  chan struct{}
	once  sync.Once
	errs  []error
	close []func(context.Context) error
}

// ConsumerConfig contains the connection details for an Event Hub.
type ConsumerConfig struct {
	// ConnectionString is an Event Hubs connection string, which names the
	// namespace, the shared access policy, and the hub. It is the simplest
	// way to connect, and the only one that works outside Azure.
	ConnectionString string

	// EventHub is the name of the hub, if the connection string does not
	// name one.
	EventHub string

	// ConsumerGroup to read from. Defaults to `$Default`.
	ConsumerGroup string

	// CheckpointStore holds each partition's progress. A nil store keeps
	// progress in memory for this process only, so a restart re-reads the
	// hub from where StartPositions say. A store backed by storage the
	// deployment already has (for example checkpoints.NewBlobStore) lets
	// partitions stay where they left off.
	CheckpointStore azeventhubs.CheckpointStore

	// StartAtEarliest is where an uncheckpointed partition begins.
	// The default is the latest event.
	StartAtEarliest bool
}

// NewConsumer connects to the hub described by cfg. It does not start reading
// until Run is called.
func NewConsumer(ctx context.Context, h *Handler, cfg ConsumerConfig) (*Consumer, error) {
	if h == nil {
		return nil, errors.New("eventhub: nil Handler")
	}
	if cfg.ConnectionString == "" {
		return nil, errors.New("eventhub: no connection string")
	}

	cc, err := azeventhubs.NewConsumerClientFromConnectionString(cfg.ConnectionString, cfg.EventHub, cfg.ConsumerGroup, nil)
	if err != nil {
		return nil, errors.Wrap(err, "connect to event hub")
	}

	var start azeventhubs.StartPosition
	start.Earliest = to.Ptr(cfg.StartAtEarliest)

	proc, err := azeventhubs.NewProcessor(cc, cfg.CheckpointStore, &azeventhubs.ProcessorOptions{
		StartPositions: azeventhubs.StartPositions{Default: start},
	})
	if err != nil {
		_ = cc.Close(context.Background())
		return nil, errors.Wrap(err, "create processor")
	}

	return &Consumer{
		h:               h,
		cc:              cc,
		proc:            proc,
		startAtEarliest: cfg.StartAtEarliest,
		done:            make(chan struct{}),
		close:           []func(context.Context) error{func(ctx context.Context) error { return cc.Close(ctx) }},
	}, nil
}

// Run reads events until the context is cancelled. It blocks, and returns
// the error the processor hit, if any.
func (c *Consumer) Run(ctx context.Context) error {
	runCtx, cancel := context.WithCancel(ctx)
	defer cancel()

	var wg sync.WaitGroup
	wg.Add(1)
	go func() {
		defer wg.Done()
		err := c.proc.Run(runCtx)
		if err != nil && !errors.Is(err, context.Canceled) {
			c.setErr(errors.Wrap(err, "event hub processor"))
		}
	}()

	// each partition is read by its own goroutine; NextPartitionClient
	// returns nil once the processor has stopped.
	wg.Add(1)
	go func() {
		defer wg.Done()
		var pwg sync.WaitGroup
		defer pwg.Wait()

		for {
			pc := c.proc.NextPartitionClient(runCtx)
			if pc == nil {
				return // processor stopped
			}
			log.Debugf(runCtx, "EventHub: reading partition %s", pc.PartitionID())
			pwg.Add(1)
			go func() {
				defer pwg.Done()
				c.processPartition(runCtx, pc)
			}()
		}
	}()

	<-runCtx.Done()
	wg.Wait()

	c.mx.Lock()
	defer c.mx.Unlock()
	if len(c.errs) == 1 {
		return c.errs[0]
	}
	return nil
}

// processPartition receives events until the context ends or the partition is
// given to someone else.
func (c *Consumer) processPartition(ctx context.Context, pc *azeventhubs.ProcessorPartitionClient) {
	defer func() { _ = pc.Close(context.Background()) }()

	for ctx.Err() == nil {
		// a bounded wait keeps shutdown prompt while the hub is quiet
		recvCtx, cancel := context.WithTimeout(ctx, time.Minute)
		events, err := pc.ReceiveEvents(recvCtx, ReceiveBatch, nil)
		cancel()
		if err != nil && !errors.Is(err, context.DeadlineExceeded) {
			var ehErr *azeventhubs.Error
			if errors.As(err, &ehErr) && ehErr.Code == azeventhubs.ErrorCodeOwnershipLost {
				log.Debugf(ctx, "EventHub: partition %s given to another reader", pc.PartitionID())
				return
			}
			c.setErr(errors.Wrap(err, "receive events"))
			if ctx.Err() != nil {
				return
			}
			// keep reading; a dropped connection is not fatal
			continue
		}
		if len(events) == 0 {
			continue
		}

		for _, e := range events {
			if err := c.handleOne(ctx, e); err != nil {
				c.setErr(errors.Wrap(err, "handle event"))
			}
		}

		last := events[len(events)-1]
		if err := pc.UpdateCheckpoint(ctx, last, nil); err != nil && ctx.Err() == nil {
			c.setErr(errors.Wrap(err, "checkpoint"))
		}
	}
}

// handleOne gives one event to the handler, in a context with the privileges
// to write to any service.
func (c *Consumer) handleOne(ctx context.Context, e *azeventhubs.ReceivedEventData) error {
	hctx := SystemContext(ctx, "EventHub")
	key := ""
	if e.PartitionKey != nil {
		key = *e.PartitionKey
	}
	return c.h.HandleEvent(hctx, key, e.Body)
}

// Shutdown stops reading. It is safe to call more than once.
func (c *Consumer) Shutdown(ctx context.Context) error {
	c.once.Do(func() { close(c.done) })

	var errs []error
	for _, fn := range c.close {
		if err := fn(ctx); err != nil && !errors.Is(err, context.Canceled) {
			errs = append(errs, err)
		}
	}

	c.mx.Lock()
	defer c.mx.Unlock()
	errs = append(errs, c.errs...)
	c.errs = nil

	switch len(errs) {
	case 0:
		return nil
	case 1:
		return errs[0]
	default:
		return fmt.Errorf("event hub: %w (%+v)", errs[0], errs[1:])
	}
}

func (c *Consumer) setErr(err error) {
	c.mx.Lock()
	defer c.mx.Unlock()
	if len(c.errs) < 10 {
		c.errs = append(c.errs, err)
	}
}

// MemoryCheckpointStore keeps each partition's progress in memory. It is used
// when no durable store is configured, so progress is lost on restart and the
// hub is re-read from where StartPositions say.
type MemoryCheckpointStore struct {
	mx    sync.Mutex
	owned map[string]azeventhubs.Ownership
	ckpt  map[string]azeventhubs.Checkpoint
}

// NewMemoryCheckpointStore creates an empty store.
func NewMemoryCheckpointStore() *MemoryCheckpointStore {
	return &MemoryCheckpointStore{
		owned: map[string]azeventhubs.Ownership{},
		ckpt:  map[string]azeventhubs.Checkpoint{},
	}
}

func ckKey(c azeventhubs.Checkpoint) string {
	return strings.Join([]string{c.FullyQualifiedNamespace, c.EventHubName, c.ConsumerGroup, c.PartitionID}, "/")
}

// SetCheckpoint stores a checkpoint.
func (m *MemoryCheckpointStore) SetCheckpoint(ctx context.Context, c azeventhubs.Checkpoint, _ *azeventhubs.SetCheckpointOptions) error {
	m.mx.Lock()
	defer m.mx.Unlock()
	m.ckpt[ckKey(c)] = c
	return nil
}

// ListCheckpoints returns every stored checkpoint.
func (m *MemoryCheckpointStore) ListCheckpoints(ctx context.Context, fqn, eventHub, consumerGroup string, _ *azeventhubs.ListCheckpointsOptions) ([]azeventhubs.Checkpoint, error) {
	prefix := strings.Join([]string{fqn, eventHub, consumerGroup}, "/") + "/"

	m.mx.Lock()
	defer m.mx.Unlock()
	var out []azeventhubs.Checkpoint
	for k, v := range m.ckpt {
		if strings.HasPrefix(k, prefix) {
			out = append(out, v)
		}
	}
	return out, nil
}

// ListOwnership returns every claimed partition.
func (m *MemoryCheckpointStore) ListOwnership(ctx context.Context, fqn, eventHub, consumerGroup string, _ *azeventhubs.ListOwnershipOptions) ([]azeventhubs.Ownership, error) {
	prefix := strings.Join([]string{fqn, eventHub, consumerGroup}, "/") + "/"

	m.mx.Lock()
	defer m.mx.Unlock()
	var out []azeventhubs.Ownership
	for k, v := range m.owned {
		if strings.HasPrefix(k, prefix) {
			out = append(out, v)
		}
	}
	return out, nil
}

// ClaimOwnership takes ownership of the partitions it can. A claim with no
// ETag always wins; one with an ETag only wins if it matches the current one.
func (m *MemoryCheckpointStore) ClaimOwnership(ctx context.Context, want []azeventhubs.Ownership, _ *azeventhubs.ClaimOwnershipOptions) ([]azeventhubs.Ownership, error) {
	m.mx.Lock()
	defer m.mx.Unlock()

	var won []azeventhubs.Ownership
	now := time.Now().UTC()
	for _, o := range want {
		key := ckKey(azeventhubs.Checkpoint{
			FullyQualifiedNamespace: o.FullyQualifiedNamespace,
			EventHubName:            o.EventHubName,
			ConsumerGroup:           o.ConsumerGroup,
			PartitionID:             o.PartitionID,
		})

		cur, exists := m.owned[key]
		if exists && o.ETag != nil && (cur.ETag == nil || *cur.ETag != *o.ETag) {
			continue // someone else has it
		}

		etag := azcore.ETag(fmt.Sprintf("mem-%d", len(m.owned)+1))
		o.OwnerID = "goalert"
		o.LastModifiedTime = now
		o.ETag = &etag
		m.owned[key] = o
		won = append(won, o)
	}

	return won, nil
}
