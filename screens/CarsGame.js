import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";

const { width, height } = Dimensions.get("window");

// 🟡 Sounds (optional — replace with your own or comment out if unused)
const SOUND_CORRECT = require("../assets/sounds/correct.mp3");
const SOUND_INCORRECT = require("../assets/sounds/incorrect.mp3");
const SOUND_CARS = require("../assets/sounds/cars.mp3");

// 🟡 Image placeholders — replace with your actual ones
const CAR_RED = require("../assets/images/car-red.png");
const CAR_BLUE = require("../assets/images/car-blue.png");
const GARAGE_RED = require("../assets/images/garage-red.png");
const GARAGE_BLUE = require("../assets/images/garage-blue.png");
const CHILD_RED = require("../assets/images/child-red.png");
const CHILD_BLUE = require("../assets/images/child-blue.png");
const BALLOON_IMAGE = require("../assets/images/balloons.png");

export default function CarsGame() {
  const [level, setLevel] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [balloons, setBalloons] = useState([]);
  const pan = new Animated.ValueXY();
  const [carColor, setCarColor] = useState("red");

  // 📦 Load saved progress
  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem("cars_level");
      if (saved) setLevel(parseInt(saved));
    })();
  }, []);

  // 🔉 Play sound helper
  async function playSound(clip) {
    const { sound } = await Audio.Sound.createAsync(clip);
    await sound.playAsync();
  }

  // 🔄 Save progress
  const saveProgress = async (next) => {
    await AsyncStorage.setItem("cars_level", next.toString());
  };

  // 🎈 Show balloons
  const showBalloons = () => {
    setBalloons(Array.from({ length: 12 }, (_, i) => i));
  };

  // 🚗 Handle next step
  const handleNext = async (success = true) => {
    if (success) await playSound(SOUND_CORRECT);
    else await playSound(SOUND_INCORRECT);

    if (level < 3) {
      const next = level + 1;
      setLevel(next);
      await saveProgress(next);
    } else {
      setCompleted(true);
      showBalloons();
    }
  };

  // 🟢 Drag-and-drop logic
  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
      useNativeDriver: false,
    }),
    onPanResponderRelease: (e, gesture) => {
      if (Math.abs(gesture.dx) > 100 || Math.abs(gesture.dy) > 100) {
        handleNext(true);
      }
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
    },
  });

  // 🎮 Levels data
  const levels = [
    {
      label: "Put the car in the right garage 🚗",
      car: CAR_RED,
      target: GARAGE_RED,
    },
    {
      label: "Pick up the child with matching color 👧",
      car: CAR_BLUE,
      target: CHILD_BLUE,
    },
    {
      label: "Memory match cars 🧠",
      car: CAR_RED,
      target: CAR_RED,
    },
    {
      label: "Match car to child's clothes 👕",
      car: CAR_BLUE,
      target: CHILD_BLUE,
    },
  ];

  return (
    <View style={styles.container}>
      {!completed ? (
        <>
          <Text style={styles.label}>{levels[level].label}</Text>
          <Image source={levels[level].target} style={styles.target} />

          <Animated.View
            {...panResponder.panHandlers}
            style={[pan.getLayout(), styles.carContainer]}
          >
            <Image source={levels[level].car} style={styles.car} />
          </Animated.View>
        </>
      ) : (
        <View style={styles.completeContainer}>
          <Text style={styles.completeText}>🎉 Great job! 🎉</Text>
          {balloons.map((b, i) => (
            <Animated.Image
              key={i}
              source={BALLOON_IMAGE}
              style={[
                styles.balloon,
                {
                  left: Math.random() * width * 0.8,
                  top: Math.random() * height * 0.5,
                },
              ]}
            />
          ))}
        </View>
      )}

      <TouchableOpacity style={styles.resetBtn} onPress={() => setLevel(0)}>
        <Text style={styles.resetText}>🔄 Reset</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#d2f7ff",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 26,
    fontWeight: "600",
    marginBottom: 20,
    textAlign: "center",
  },
  target: {
    width: 200,
    height: 200,
    resizeMode: "contain",
    marginBottom: 20,
  },
  carContainer: {
    position: "absolute",
    bottom: 100,
  },
  car: {
    width: 120,
    height: 120,
    resizeMode: "contain",
  },
  completeContainer: {
    alignItems: "center",
  },
  completeText: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 20,
  },
  balloon: {
    position: "absolute",
    width: 60,
    height: 100,
    resizeMode: "contain",
  },
  resetBtn: {
    position: "absolute",
    top: 50,
    right: 20,
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: 10,
  },
  resetText: {
    fontSize: 18,
  },
});
