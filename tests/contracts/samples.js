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
  const icon = (slot, base) =>
    slot?.props.color && slot.props.color !== 'inherit'
      ? tokens['icon.color.' + slot.props.color]
      : base
  return [
    props.startIcon && icon(props.startIcon, label),
    label,
    props.endIcon && icon(props.endIcon, pressed ? tokens['action.accentPressed'] : label),
  ].filter(Boolean)
}
