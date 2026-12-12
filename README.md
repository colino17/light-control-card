# Light Control Card
A custom card for [Home Assistant](https://www.home-assistant.io/) designed to control various light devices.

## How to Install
1. Open the "Marketplace" from Home Assistant Settings.
2. Choose the "Add from link" option in the top right and add ["https://github.com/colino17/light-control-card"](https://github.com/colino17/light-control-card)
3. Install the newly added card in the same manner as any other Marketplace item.

## How to Configure
All settings can be configured via the UI, or via YAML. An example of the latter is below:

```yaml
type: custom:light-control-card
# CHOOSE EITHER "tiles" (DEFAULT) OR "list" THEMING FOR PILLS
layout: tiles
# CHOOSE EITHER "bright" (DEFAULT) OR "soft" THEMING FOR PILLS
pill_style: bright
show_all_button: true
sections:
  - title: Outdoor
    lights:
      - entity: light.front
        name: Front
      - entity: light.porch
        name: Side
    selects:
      - entity: input_select.holiday_light_preset
        name: Outdoor Holiday Presets
  - title: Indoor
    lights:
      - light.living_room
      - light.entry_lamp
      - light.master_bedroom
```

## Screenshots
<img width="542" height="406" alt="Screenshot_2026-12-11_20-07-07" src="https://github.com/user-attachments/assets/1eefaf02-8862-4a54-aef7-cf8c5133c921" />

## Disclosure
Claude was heavily used to assist the development of the subject code.
