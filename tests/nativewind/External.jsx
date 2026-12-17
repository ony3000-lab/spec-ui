import { Text } from '@spec-ui/react-native'

export function External({ style, children, ...props }) {
  return (
    <Text
      {...props}
      className="font-sui-semibold text-sui-base leading-sui-base text-sui-action-label"
      style={style}
    >
      {children}
    </Text>
  )
}
