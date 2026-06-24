import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useGame } from "@/src/store/GameContext";
import { colors } from "@/src/theme";

export default function Index() {
  const { state, ready } = useGame();

  if (!ready) {
    return (
      <View style={styles.loader} testID="boot-loader">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!state.onboarded) {
    return <Redirect href="/onboarding" />;
  }
  return <Redirect href="/(tabs)/quests" />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
});
