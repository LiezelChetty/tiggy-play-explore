import React from "react";
import { View, ImageBackground, TouchableOpacity, Image, StyleSheet } from "react-native";

export default function GameMenu({ navigation }) {
  return (
    <ImageBackground
      source={require("../assets/images/game-screen.png")}
      style={styles.bg}
      resizeMode="cover"
    >
      <View style={styles.container}>
        <TouchableOpacity onPress={() => navigation.navigate("DuckGame")}>
          <Image source={require("../assets/images/duck-icon.png")} style={styles.icon} />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate("CarsGame")}>
          <Image source={require("../assets/images/car-icon.png")} style={styles.icon} />
        </TouchableOpacity>

        {/* Future: Tiger + Dogs */}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    padding: 20,
  },
  icon: {
    width: 150,
    height: 150,
    margin: 20,
  },
});
