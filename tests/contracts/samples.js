export function withSlots(props, render) {
  return Object.fromEntries(
    Object.entries(props).map(([name, value]) => [
      name,
      value?.component === 'Icon' ? render(value.props) : value,
    ]),
  )
}
export function buttonColors(props, pressed, tokens) {
  const label =
    tokens[
      props.disabled ? 'action.labelDisabled' : pressed ? 'action.labelPressed' : 'action.label'
    ]
  const icon = (slot) =>
    slot.props.color && slot.props.color !== 'inherit'
      ? tokens['icon.color.' + slot.props.color]
      : label
  return [
    props.startIcon && icon(props.startIcon),
    label,
    props.endIcon && icon(props.endIcon),
  ].filter(Boolean)
}

// Each expected triple is [start icon, label, end icon].
export function slotColorCases(tokens) {
  const label = tokens['action.label']
  const pressed = tokens['action.labelPressed']
  const disabled = tokens['action.labelDisabled']
  const inverse = tokens['icon.color.inverse']
  const props = {
    label: 'Continue',
    startIcon: { component: 'Icon', props: { name: 'check' } },
    endIcon: { component: 'Icon', props: { name: 'arrow-right', color: 'inherit' } },
  }
  return [
    {
      name: 'implicit and explicit inheritance',
      component: 'Button',
      props,
      idle: [label, label, label],
      pressed: [pressed, pressed, pressed],
    },
    {
      name: 'disabled inheritance',
      component: 'Button',
      props: { ...props, disabled: true },
      idle: [disabled, disabled, disabled],
      pressed: [disabled, disabled, disabled],
    },
    {
      name: 'pressed end slot overrides inheritance',
      component: 'SlotButton',
      props,
      idle: [label, label, label],
      pressed: [pressed, pressed, tokens['action.accentPressed']],
    },
    {
      name: 'explicit icon color overrides slot',
      component: 'SlotButton',
      props: {
        ...props,
        endIcon: { component: 'Icon', props: { name: 'arrow-right', color: 'inverse' } },
      },
      idle: [label, label, inverse],
      pressed: [pressed, pressed, inverse],
    },
  ]
}
