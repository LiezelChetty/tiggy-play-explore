import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ImageBackground,
  Animated,
} from "react-native";
import { Audio } from "expo-av";

const BG = require("../assets/images/background.png");
const LOGO = require("../assets/images/logo.png");
const DUCK_ICON = require("../assets/images/duck-icon.png");

export default function HomeScreen({ navigation }) {
  const [showButtons, setShowButtons] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const slideAnim = useRef(new Animated.Value(100)).current;

  // 🎵 Play background theme music on load
  useEffect(() => {
    let sound;
    (async () => {
      try {
        sound = new Audio.Sound();
        await sound.loadAsync(require("../assets/voice/theme.m4a")); // your theme song
        await sound.playAsync();
        sound.setIsLoopingAsync(true);
      } catch (e) {
        console.log("Theme sound error:", e);
      }
    })();
    return () => sound && sound.unloadAsync();
  }, []);

  // 🎨 Logo pulse animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(logoScale, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(logoScale, { toValue: 0.8, duration: 1200, useNativeDriver: true }),
      ])
    ).start();

    Animated.timing(fadeAnim, { toValue: 1, duration: 2000, useNativeDriver: true }).start();
  }, []);

  // 📲 On tap: fade text out + slide in game buttons
  const handleTap = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
    ]).start(() => setShowButtons(true));
  };

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      {/* 🪩 Animated Logo */}
      <Animated.Image
        source={LOGO}
        style={[styles.logo, { transform: [{ scale: logoScale }] }]}
        resizeMode="contain"
      />

      {/* 👆 Tap to Play */}
      {!showButtons && (
        <Animated.View style={[styles.tapArea, { opacity: fadeAnim }]}>
          <TouchableOpacity onPress={handleTap} activeOpacity={0.7}>
            <Text style={styles.tapText}>👆 Tap to Play 👆</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* 🟢 Game Buttons Slide In */}
      {showButtons && (
        <Animated.View style={[styles.buttonContainer, { transform: [{ translateY: slideAnim }] }]}>
          <TouchableOpacity
            style={styles.gameButton}
            onPress={() => navigation.navigate("DuckGame")}
          >
            <Image source={DUCK_ICON} style={styles.icon} resizeMode="contain" />
            <Text style={styles.buttonText}>🦆 Duck Game</Text>
          </TouchableOpacity>

          {/* (Future) Add more game buttons here */}
          {/* <TouchableOpacity style={styles.gameButton}>
            <Text style={styles.buttonText}>🚗 Cars Game</Text>
          </TouchableOpacity> */}
        </Animated.View>
      )}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 300,
    height: 300,
    marginBottom: 40,
  },
  tapArea: {
    position: "absolute",
    bottom: 100,
  },
  tapText: {
    fontSize: 28,
    color: "#fff",
    fontWeight: "700",
    textAlign: "center",
    textShadowColor: "#000",
    textShadowRadius: 4,
  },
  buttonContainer: {
    position: "absolute",
    bottom: 120,
    alignItems: "center",
    width: "100%",
  },
  gameButton: {
    flexDirection: "row",
    backgroundColor: "#ffcf03",
    paddingVertical: 18,
    paddingHorizontal: 36,
    borderRadius: 40,
    marginBottom: 20,
    alignItems: "center",
    elevation: 4,
  },
  icon: {
    width: 50,
    height: 50,
    marginRight: 12,
  },
  buttonText: {
    fontSize: 24,
    color: "#000",
    fontWeight: "800",
  },
});
