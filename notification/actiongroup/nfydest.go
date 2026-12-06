package actiongroup

import (
	"context"

	"github.com/target/goalert/config"
	"github.com/target/goalert/gadb"
	"github.com/target/goalert/notification/nfydest"
	"github.com/target/goalert/validation"
	"github.com/target/goalert/validation/validate"
)

const (
	DestTypeActionGroup = "builtin-action-group"
	FieldName           = "action_group_name"
	FallbackIconURL     = "builtin://action-group"
)

// NewActionGroupDest returns a destination for an Azure Action Group name.
func NewActionGroupDest(name string) gadb.DestV1 {
	return gadb.NewDestV1(DestTypeActionGroup, FieldName, name)
}

var _ nfydest.Provider = (*Sender)(nil)

func (Sender) ID() string { return DestTypeActionGroup }

func (Sender) TypeInfo(ctx context.Context) (*nfydest.TypeInfo, error) {
	cfg := config.FromContext(ctx)
	return &nfydest.TypeInfo{
		Type:                       DestTypeActionGroup,
		Name:                       "Azure Action Group",
		Enabled:                    cfg.ActionGroup.Enable,
		SupportsAlertNotifications: true,
		SupportsStatusUpdates:      true,
		RequiredFields: []nfydest.FieldConfig{{
			FieldID:            FieldName,
			Label:              "Action Group Name",
			PlaceholderText:    "my-action-group",
			Hint:               "Azure Action Groups Documentation",
			HintURL:            "https://learn.microsoft.com/azure/azure-monitor/alerts/action-groups",
			SupportsValidation: true,
		}},
	}, nil
}

// ValidateField checks the action group name against Azure's own rules.
func (s *Sender) ValidateField(ctx context.Context, fieldID, value string) error {
	switch fieldID {
	case FieldName:
		return validate.ActionGroupName(FieldName, value)
	}

	return validation.NewGenericError("unknown field ID")
}

func (s *Sender) DisplayInfo(ctx context.Context, args map[string]string) (*nfydest.DisplayInfo, error) {
	if args == nil {
		args = make(map[string]string)
	}

	name := args[FieldName]
	if name == "" {
		return nil, validation.NewGenericError(FieldName + " is required")
	}

	return &nfydest.DisplayInfo{
		IconURL:     FallbackIconURL,
		IconAltText: "Azure Action Group",
		Text:        name,
	}, nil
}
