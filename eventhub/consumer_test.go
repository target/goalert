package eventhub

import (
	"context"
	"testing"

	"github.com/Azure/azure-sdk-for-go/sdk/azcore"
	"github.com/Azure/azure-sdk-for-go/sdk/azcore/to"
	"github.com/Azure/azure-sdk-for-go/sdk/messaging/azeventhubs/v2"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/target/goalert/alert"
	"github.com/target/goalert/service"
)

func TestMemoryCheckpointStore(t *testing.T) {
	s := NewMemoryCheckpointStore()

	ctx := context.Background()

	// nothing stored to start with
	got, err := s.ListCheckpoints(ctx, "ns", "eh", "cg", nil)
	require.NoError(t, err)
	assert.Empty(t, got)

	require.NoError(t, s.SetCheckpoint(ctx, azeventhubs.Checkpoint{
		FullyQualifiedNamespace: "ns",
		EventHubName:            "eh",
		ConsumerGroup:           "cg",
		PartitionID:             "0",
		Offset:                  to.Ptr("abc"),
		SequenceNumber:          to.Ptr[int64](7),
	}, nil))

	// checkpoints are listed per namespace/hub/group
	got, err = s.ListCheckpoints(ctx, "ns", "eh", "cg", nil)
	require.NoError(t, err)
	require.Len(t, got, 1)
	assert.Equal(t, "abc", *got[0].Offset)
	assert.EqualValues(t, 7, *got[0].SequenceNumber)

	other, err := s.ListCheckpoints(ctx, "ns", "eh", "other-cg", nil)
	require.NoError(t, err)
	assert.Empty(t, other, "a different consumer group has no checkpoints")

	// claiming without an etag always wins
	claim := azeventhubs.Ownership{
		FullyQualifiedNamespace: "ns",
		EventHubName:            "eh",
		ConsumerGroup:           "cg",
		PartitionID:             "0",
	}
	won, err := s.ClaimOwnership(ctx, []azeventhubs.Ownership{claim}, nil)
	require.NoError(t, err)
	require.Len(t, won, 1)

	own, err := s.ListOwnership(ctx, "ns", "eh", "cg", nil)
	require.NoError(t, err)
	require.Len(t, own, 1)
	assert.NotNil(t, own[0].ETag)
	assert.NotZero(t, own[0].LastModifiedTime)

	// a claim whose etag does not match loses
	lost, err := s.ClaimOwnership(ctx, []azeventhubs.Ownership{{
		FullyQualifiedNamespace: "ns",
		EventHubName:            "eh",
		ConsumerGroup:           "cg",
		PartitionID:             "0",
		ETag:                    to.Ptr[azcore.ETag]("someone-else's"),
	}}, nil)
	require.NoError(t, err)
	assert.Empty(t, lost)

	// ...and one that matches wins again
	wonAgain, err := s.ClaimOwnership(ctx, []azeventhubs.Ownership{{
		FullyQualifiedNamespace: "ns",
		EventHubName:            "eh",
		ConsumerGroup:           "cg",
		PartitionID:             "0",
		ETag:                    own[0].ETag,
	}}, nil)
	require.NoError(t, err)
	assert.Len(t, wonAgain, 1)
}

func TestNewConsumerValidation(t *testing.T) {
	_, err := NewConsumer(context.Background(), nil, ConsumerConfig{ConnectionString: "Endpoint=sb://x"})
	require.Error(t, err, "nil handler")

	h, err := NewHandler(Config{AlertStore: &alert.Store{}, ServiceStore: &service.Store{}})
	require.NoError(t, err)

	_, err = NewConsumer(context.Background(), h, ConsumerConfig{})
	require.Error(t, err, "no connection string")
}
