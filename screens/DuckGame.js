// screens/DuckGame.js
import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Dimensions,
  Animated,
  PanResponder,
  TouchableOpacity,
} from "react-native";
import { Audio } from "expo-av";

const { width, height } = Dimensions.get("window");

// ✅ Placeholder assets
const IMG = {
  bg: require("../assets/images/duck-background.png"),
  duck1: require("../assets/images/duck-1.png"),
  duck2: require("../assets/images/duck-2.png"),
  duck3: require("../assets/images/duck-3.png"),
  duck4: require("../assets/images/duck-4.png"),
  bucket: require("../assets/images/bucket.png"),
  mummy: require("../assets/images/mummy-duck.png"),
  bread: require("../assets/images/bread.png"),
};
const DUCKS = [IMG.duck1, IMG.duck2, IMG.duck3, IMG.duck4];

const VOICE = {
  wellDone: require("../assets/voice/well-done.m4a"),
  byeBye: require("../assets/voice/bye-bye.m4a"),
  thereHeIs: require("../assets/voice/there-he-is.m4a"),
};

export default function DuckGame({ navigation }) {
  const [level, setLevel] = useState(1);
  const [placedCount, setPlacedCount] = useState(0);

  // 🧮 Responsive sizing
  const S = useMemo(() => {
    const duck = Math.round(width * 0.22);
    const bucketW = Math.round(width * 0.25);
    const bucketH = bucketW * 0.5;
    const margin = width * 0.04;
    const rowW = bucketW * 4 + margin * 3;
    const rowLeft = (width - rowW) / 2;
    const bucketY = height - bucketH - 40;
    const duckY = bucketY - duck - 40;
    return { duck, bucketW, bucketH, margin, rowLeft, bucketY, duckY };
  }, []);

  // 🪣 Bucket positions
  const bucketXs = useMemo(
    () => Array.from({ length: 4 }, (_, i) => S.rowLeft + i * (S.bucketW + S.margin)),
    [S]
  );

  // 🪿 Duck positions
  const duckPos = [
    useRef(new Animated.ValueXY({ x: -300, y: S.duckY })).current,
    useRef(new Animated.ValueXY({ x: -360, y: S.duckY })).current,
    useRef(new Animated.ValueXY({ x: -420, y: S.duckY })).current,
    useRef(new Animated.ValueXY({ x: -480, y: S.duckY })).current,
  ];

  const bob = useRef(new Animated.Value(0)).current;

  const play = async (file) => {
    try {
      const { sound } = await Audio.Sound.createAsync(file);
      await sound.playAsync();
      return sound;
    } catch (e) {
      console.log("Audio error:", e);
    }
  };

  // 🪿 Float ducks in simultaneously
  useEffect(() => {
    if (level !== 1) return;
    Animated.parallel(
      duckPos.map((p, i) =>
        Animated.timing(p, {
          toValue: { x: bucketXs[i] + S.bucketW / 2 - S.duck / 2, y: S.duckY },
          duration: 900,
          useNativeDriver: false,
        })
      )
    ).start(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(bob, { toValue: -5, duration: 800, useNativeDriver: true }),
          Animated.timing(bob, { toValue: 5, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    });
  }, [level]);

  // 🖐️ Drag Ducks → Buckets
  const responders = duckPos.map((p, i) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => level === 1,
      onPanResponderGrant: () => {
        p.setOffset(p.__getValue());
        p.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: p.x, dy: p.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: () => {
        p.flattenOffset();
        const cur = p.__getValue();
        const duckCenter = { x: cur.x + S.duck / 2, y: cur.y + S.duck / 2 };
        const bucketCenter = {
          x: bucketXs[i] + S.bucketW / 2,
          y: S.bucketY + S.bucketH / 2,
        };
        const dx = Math.abs(duckCenter.x - bucketCenter.x);
        const dy = Math.abs(duckCenter.y - bucketCenter.y);
        const snap = dx < S.bucketW * 0.5 && dy < S.bucketH * 0.5;

        Animated.spring(p, {
          toValue: snap
            ? { x: bucketCenter.x - S.duck / 2, y: S.bucketY }
            : { x: bucketXs[i] + S.bucketW / 2 - S.duck / 2, y: S.duckY },
          useNativeDriver: false,
        }).start(() => {
          if (snap) {
            setPlacedCount((n) => n + 1);
          }
        });
      },
    })
  );

  // ➡️ Next Level
  useEffect(() => {
    if (placedCount === 4 && level === 1) {
      setTimeout(() => setLevel(2), 800);
    }
  }, [placedCount]);

  // 🍞 Level 2 – Bread → Duck
  const breadPos = useRef(new Animated.ValueXY({ x: 50, y: S.bucketY - 80 })).current;
  const breadResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => level === 2,
      onPanResponderGrant: () => {
        breadPos.setOffset(breadPos.__getValue());
        breadPos.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: breadPos.x, dy: breadPos.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: () => {
        breadPos.flattenOffset();
        Animated.spring(breadPos, {
          toValue: { x: width * 0.7, y: S.duckY },
          useNativeDriver: false,
        }).start(() => setTimeout(() => setLevel(3), 800));
      },
    })
  ).current;

  // 🐤 Level 3 – Duck → Mummy
  const l3Duck = useRef(new Animated.ValueXY({ x: 50, y: S.duckY })).current;
  const l3Responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => level === 3,
      onPanResponderGrant: () => {
        l3Duck.setOffset(l3Duck.__getValue());
        l3Duck.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: l3Duck.x, dy: l3Duck.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: async () => {
        l3Duck.flattenOffset();
        await play(VOICE.thereHeIs);
        setTimeout(() => setLevel(4), 1000);
      },
    })
  ).current;

  // 🎉 Level 4 – Balloons + Audio + Auto Return
  useEffect(() => {
    if (level === 4) {
      (async () => {
        await play(VOICE.wellDone);
        setTimeout(async () => {
          await play(VOICE.byeBye);
          setTimeout(() => navigation.navigate("Home"), 2000);
        }, 1200);
      })();
    }
  }, [level]);

  return (
    <ImageBackground source={IMG.bg} style={styles.bg}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.level}>Level {Math.min(level, 3)} / 3</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Level 1 */}
      {level === 1 &&
        bucketXs.map((x, i) => (
          <Image
            key={i}
            source={IMG.bucket}
            style={[styles.bucket, { left: x, top: S.bucketY, width: S.bucketW, height: S.bucketH }]}
          />
        ))}
      {level === 1 &&
        DUCKS.map((src, i) => (
          <Animated.Image
            key={i}
            source={src}
            style={[
              styles.duck,
              {
                width: S.duck,
                height: S.duck,
                transform: [{ translateX: duckPos[i].x }, { translateY: duckPos[i].y }, { translateY: bob }],
              },
            ]}
            {...responders[i].panHandlers}
          />
        ))}

      {/* Level 2 */}
      {level === 2 && (
        <>
          <Image source={IMG.duck1} style={{ position: "absolute", left: width * 0.7, top: S.duckY, width: S.duck, height: S.duck }} />
          <Animated.Image
            source={IMG.bread}
            style={{ position: "absolute", width: S.duck * 0.6, height: S.duck * 0.6, transform: [{ translateX: breadPos.x }, { translateY: breadPos.y }] }}
            {...breadResponder.panHandlers}
          />
        </>
      )}

      {/* Level 3 */}
      {level === 3 && (
        <>
          <Image source={IMG.mummy} style={{ position: "absolute", right: 20, top: S.duckY, width: S.duck * 1.2, height: S.duck * 1.2 }} />
          <Animated.Image
            source={IMG.duck2}
            style={{ position: "absolute", width: S.duck, height: S.duck, transform: [{ translateX: l3Duck.x }, { translateY: l3Duck.y }] }}
            {...l3Responder.panHandlers}
          />
        </>
      )}

      {/* Level 4 */}
      {level === 4 && <Balloons />}
    </ImageBackground>
  );
}

function Balloons() {
  const { width, height } = Dimensions.get("window");
  const y = useRef(new Animated.Value(height)).current;
  useEffect(() => {
    Animated.timing(y, { toValue: -100, duration: 3000, useNativeDriver: true }).start();
  }, []);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.Text style={[styles.balloon, { left: width / 2 - 30, transform: [{ translateY: y }] }]}>🎈</Animated.Text>
      <Text style={styles.done}>Well done!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  topBar: { position: "absolute", top: 40, width: "100%", alignItems: "center" },
  back: { color: "#fff", fontSize: 24, position: "absolute", left: 20 },
  level: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  bucket: { position: "absolute", resizeMode: "contain" },
  duck: { position: "absolute", resizeMode: "contain" },
  balloon: { fontSize: 64, position: "absolute" },
  done: { textAlign: "center", marginTop: 200, fontSize: 36, color: "#fff", fontWeight: "bold" },
});
