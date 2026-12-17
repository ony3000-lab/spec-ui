import { Text } from '@spec-ui/react-native'

export function Weights() {
  return (
    <>
      <Text className="font-sui-regular">Regular</Text>
      <Text className="font-sui-medium">Medium</Text>
      <Text className="font-sui-action-label-weight">Action</Text>
      <Text className="font-sui-heading-weight">Heading</Text>
      <Text className="font-sui-bold">Bold</Text>
      <Text className="font-semibold">Standard</Text>
      <Text className="typo-sui-heading tracking-sui-wide font-sui-semibold">Composed</Text>
      <Text className="font-product font-semibold">Product</Text>
    </>
  )
}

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
