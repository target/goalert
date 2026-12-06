package app

import (
	"context"
	"log/slog"

	"github.com/pkg/errors"
	"github.com/target/goalert/eventhub"
)

// initEventHub connects to the Event Hub named by the configuration, if there
// is one. Reading it starts when the app runs (see _Run).
func (app *App) initEventHub(ctx context.Context) error {
	cfg := app.ConfigStore.Config()
	if !cfg.EventHub.Enable {
		return nil
	}

	conn := app.cfg.EventHubConnectionString
	if conn == "" {
		conn = cfg.EventHub.ConnectionString
	}
	if conn == "" {
		app.Logger.WarnContext(ctx, "Event Hub reception is enabled, but no connection string is set.")
		return nil
	}

	h, err := eventhub.NewHandler(eventhub.Config{
		AlertStore:   app.AlertStore,
		ServiceStore: app.ServiceStore,
	})
	if err != nil {
		return errors.Wrap(err, "init event hub handler")
	}

	consumer, err := eventhub.NewConsumer(ctx, h, eventhub.ConsumerConfig{
		ConnectionString: conn,
		EventHub:         app.cfg.EventHubName,
		ConsumerGroup:    app.cfg.EventHubConsumerGroup,
		StartAtEarliest:  app.cfg.EventHubStartAtEarliest,
		CheckpointStore:  eventhub.NewMemoryCheckpointStore(),
	})
	if err != nil {
		return errors.Wrap(err, "init event hub consumer")
	}

	app.eventHub = consumer

	app.Logger.InfoContext(ctx, "Reading alerts from an Event Hub.",
		slog.String("hub", app.cfg.EventHubName),
	)

	return nil
}
