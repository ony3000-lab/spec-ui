import { View, Text } from 'react-native'
export function App() {
  return (
    <View className="bg-sui-action-primary dark:bg-sui-dark-action-primary p-sui-md rounded-sui-md w-sui-switch-width h-sui-control-md opacity-sui-disabled mt-team mb-4">
      <Text className="text-sui-base leading-sui-base font-sui-semibold text-sui-action-label dark:text-sui-dark-action-label">
        저장
      </Text>
      <Text className="font-sui-regular">본문</Text>
      <Text className="font-sui-medium">보통</Text>
      <Text className="font-sui-bold">강조</Text>
      <Text className="font-sui-heading-weight">제목</Text>
      <Text className="font-sui-action-label-weight">레이블</Text>
      <Text className="font-semibold">기본 유틸리티</Text>
    </View>
  )
}
