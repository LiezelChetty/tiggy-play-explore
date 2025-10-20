import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Animated, Image, StatusBar } from "react-native";
import { Audio } from "expo-av";

export default function SplashScreen({ navigation }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // 🎵 Play theme song on mount
  useEffect(() => {
    let sound;
    (async () => {
      sound = await Audio.Sound.createAsync(require("../assets/sounds/theme song background.mp3"), {
        isLooping: true,
      });
      await sound.sound.playAsync();
    })();
    return () => {
      if (sound) sound.sound.stopAsync();
    };
  }, []);

  // ✨ Fade in logo
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar hidden />
      <Animated.Image
        source={require("../assets/images/tiggy-logo.png")}
        style={[styles.logo, { opacity: fadeAnim }]}
        resizeMode="contain"
      />
      <TouchableOpacity style={styles.tapButton} onPress={() => navigation.replace("Home")}>
        <Text style={styles.tapText}>✨ Tap to Start ✨</Text>
      </TouchableOpacity>
      <Text style={styles.footer}>Made with love by Mummy ❤️</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fffceb",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 300,
    height: 300,
    marginBottom: 50,
  },
  tapButton: {
    backgroundColor: "#ffcf03",
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 30,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 5,
  },
  tapText: {
    fontSize: 24,
    fontWeight: "600",
  },
  footer: {
    position: "absolute",
    bottom: 40,
    fontSize: 18,
    color: "#555",
    fontStyle: "italic",
  },
});
