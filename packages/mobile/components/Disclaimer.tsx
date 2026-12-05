import React from "react";
import { Text, View } from "react-native";

const Disclaimer = React.memo(function Disclaimer() {
  return (
    <View className="rounded-lg m-3 my-6 bg-red-50 p-6 dark:bg-red-950/40">
      <Text className="mb-2 text-xl font-medium leading-tight text-neutral-800 dark:text-neutral-100">
        Disclaimer
      </Text>
      <Text className="mb-4 text-base text-neutral-600 dark:text-neutral-300">
        This app may contain errors. If you find one, please help us fix it.
      </Text>
      <Text className="mb-4 text-base text-neutral-600 dark:text-neutral-300">
        Psychoactive use is embedded in cultural and environmental contexts and
        should be treated with caution and respect.
      </Text>
      <Text className="mb-4 text-base text-neutral-600 dark:text-neutral-300">
        We promote psychoactive science and do not endorse illegal activity. We
        are fully compliant with NSW and federal Australian law.
      </Text>
    </View>
  );
});

export default Disclaimer;
