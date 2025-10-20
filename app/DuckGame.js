// screens/DuckGame.js
import React, { useEffect, useMemo, useRef, useState } from "react";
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

// ---- Static image requires (no dynamic paths)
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

// ---- Voice files
const VOICE = {
  wellDone: require("../assets/voice/well-done.m4a"),
  byeBye: require("../assets/voice/bye-bye.m4a"),
  thereHeIs: require("../assets/voice/there-he-is.m4a"),
};

export default function DuckGame({ navigation }) {
  // 🔢 Level order (as you confirmed): 1 = buckets, 2 = bread, 3 = mummy, 4 = celebration
  const [level, setLevel] = useState(1);
  const [placedCount, setPlacedCount] = useState(0); // level 1 ducks snapped count

  // 🧮 Responsive sizes (toddler-friendly, large)
  const S = useMemo(() => {
    const duck = Math.round(Math.min(220, Math.max(140, width * 0.24))); // big ducks
    const bucketW = Math.round(Math.min(260, Math.max(180, width * 0.28)));
    const bucketH = Math.round(bucketW * 0.5);
    const margin = Math.round(Math.max(16, width * 0.04));
    const rowW = bucketW * 4 + margin * 3;
    const rowLeft = Math.max(12, Math.round((width - rowW) / 2));
    const bucketY = Math.round(height - bucketH - 26);
    const waterTop = Math.round(height * 0.58);
    // Ducks stop slightly ABOVE buckets so player drags DOWN into them
    const duckY = Math.min(bucketY - duck - 28, Math.round(waterTop - duck * 0.15));
    return { duck, bucketW, bucketH, margin, rowLeft, bucketY, duckY, waterTop };
  }, []);

  // 🪣 Bucket X positions (4 in a row)
  const bucketXs = useMemo(() => {
    const xs = [];
    for (let i = 0; i < 4; i++) xs.push(S.rowLeft + i * (S.bucketW + S.margin));
    return xs;
  }, [S]);

  // 🪿 Duck positions (Animated translateX/translateY)
  const duckPos = [
    useRef(new Animated.ValueXY({ x: -300, y: S.duckY })).current,
    useRef(new Animated.ValueXY({ x: -360, y: S.duckY + 10 })).current,
    useRef(new Animated.ValueXY({ x: -420, y: S.duckY + 18 })).current,
    useRef(new Animated.ValueXY({ x: -480, y: S.duckY + 24 })).current,
  ];

  // Gentle bobbing while idle above water
  const bob = useRef(new Animated.Value(0)).current;

  // 🔊 helper to play a sound file
  const play = async (file) => {
    try {
      const { sound } = await Audio.Sound.createAsync(file);
      await sound.playAsync();
      return sound;
    } catch (e) {
      console.log("audio error:", e);
      return null;
    }
  };

  // ▶️ Level 1 intro animation: float all ducks in simultaneously from left → stop above each bucket
  useEffect(() => {
    if (level !== 1) return;
    Animated.parallel(
      duckPos.map((p, i) =>
        Animated.timing(p, {
          toValue: { x: bucketXs[i] + S.bucketW * 0.5 - S.duck * 0.5, y: S.duckY + i * 4 },
          duration: 900,
          useNativeDriver: false,
        })
      )
    ).start(() => {
      // start bobbing loop
      Animated.loop(
        Animated.sequence([
          Animated.timing(bob, { toValue: -4, duration: 900, useNativeDriver: true }),
          Animated.timing(bob, { toValue: 4, duration: 900, useNativeDriver: true }),
        ])
      ).start();
    });
  }, [level, bucketXs, S.duckY, S.bucketW, S.duck]);

  // ✋ Drag responders for level 1 (each duck snaps to its matching bucket index)
  const responders = duckPos.map((p, i) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => level === 1,
      onPanResponderGrant: () => {
        p.setOffset(p.__getValue());
        p.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: p.x, dy: p.y }], { useNativeDriver: false }),
      onPanResponderRelease: () => {
        p.flattenOffset();
        // current top-left coords of the duck image
        const cur = p.__getValue();
        const duckCenter = {
          x: cur.x + S.duck / 2,
          y: cur.y + S.duck / 2,
        };
        const bucketCenter = {
          x: bucketXs[i] + S.bucketW / 2,
          y: S.bucketY + S.bucketH * 0.35,
        };
        const dx = Math.abs(duckCenter.x - bucketCenter.x);
        const dy = Math.abs(duckCenter.y - bucketCenter.y);
        const hitRadius = Math.max(S.bucketW * 0.45, S.duck * 0.7); // forgiving for toddlers

        const snap =
          dx < hitRadius && dy < hitRadius && // inside catch zone
          cur.y < S.bucketY + S.bucketH * 0.2; // ensure dragged downwards, not dropped from below

        Animated.spring(
          p,
          {
            toValue: snap
              ? {
                  x: bucketCenter.x - S.duck * 0.5,
                  y: S.bucketY + S.bucketH * 0.05, // sit nicely in bucket
                }
              : {
                  // reset back above this duck's bucket
                  x: bucketXs[i] + S.bucketW * 0.5 - S.duck * 0.5,
                  y: S.duckY + i * 4,
                },
            useNativeDriver: false,
          }
        ).start(() => {
          if (snap) {
            // lock this duck by disabling further drags (replace handler with no-op)
            responders[i] = PanResponder.create({ onStartShouldSetPanResponder: () => false });
            setPlacedCount((n) => (n >= 4 ? n : n + 1));
          }
        });
      },
    })
  );

  // ➡️ Auto-advance to Level 2 (Bread) when all 4 ducks are in buckets
  useEffect(() => {
    if (level === 1 && placedCount === 4) {
      const t = setTimeout(() => setLevel(2), 650);
      return () => clearTimeout(t);
    }
  }, [placedCount, level]);

  // ---------- Level 2: FEED THE DUCK (drag bread to duck) ----------
  // Pre-place a duck at right; drag bread from left up to that duck
  const l2DuckPos = { x: Math.round(width * 0.70), y: S.duckY }; // static image position
  const breadPos = useRef(
    new Animated.ValueXY({
      x: Math.round(S.rowLeft),
      y: Math.round(S.bucketY - S.duck * 0.2),
    })
  ).current;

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
        const cur = breadPos.__getValue();
        const duckCenter = {
          x: l2DuckPos.x + S.duck * 0.6,
          y: l2DuckPos.y + S.duck * 0.6,
        };
        const dx = Math.abs(cur.x - duckCenter.x);
        const dy = Math.abs(cur.y - duckCenter.y);
        const snap = dx < S.duck * 0.8 && dy < S.duck * 0.8; // forgiving

        Animated.spring(breadPos, {
          toValue: snap
            ? { x: duckCenter.x - (S.duck * 0.35), y: duckCenter.y - (S.duck * 0.35) }
            : { x: Math.round(S.rowLeft), y: Math.round(S.bucketY - S.duck * 0.2) },
          useNativeDriver: false,
        }).start(async () => {
          if (snap) {
            // tiny "happy bounce"
            const bounce = new Animated.Value(0);
            Animated.sequence([
              Animated.timing(bounce, { toValue: -6, duration: 120, useNativeDriver: true }),
              Animated.timing(bounce, { toValue: 0, duration: 140, useNativeDriver: true }),
            ]).start();
            // advance to Level 3 after a beat
            const t = setTimeout(() => setLevel(3), 700);
            return () => clearTimeout(t);
          }
        });
      },
    })
  ).current;

  // ---------- Level 3: FIND MUMMY (drag duck to mummy) ----------
  const l3DuckAnim = useRef(new Animated.ValueXY({ x: S.rowLeft, y: S.duckY })).current;
  const mummyTarget = { x: Math.round(width - S.duck * 1.3), y: Math.round(S.duckY) };

  const l3Responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => level === 3,
      onPanResponderGrant: () => {
        l3DuckAnim.setOffset(l3DuckAnim.__getValue());
        l3DuckAnim.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: l3DuckAnim.x, dy: l3DuckAnim.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: async () => {
        l3DuckAnim.flattenOffset();
        const cur = l3DuckAnim.__getValue();
        const dx = Math.abs(cur.x - mummyTarget.x);
        const dy = Math.abs(cur.y - mummyTarget.y);
        const snap = dx < S.duck && dy < S.duck;

        Animated.spring(l3DuckAnim, {
          toValue: snap ? mummyTarget : { x: S.rowLeft, y: S.duckY },
          useNativeDriver: false,
        }).start(async () => {
          if (snap) {
            await play(VOICE.thereHeIs);
            setTimeout(() => setLevel(4), 400); // go celebrate
          }
        });
      },
    })
  ).current;

  // ---------- Level 4: CELEBRATION (balloons + well-done + bye-bye + auto-home) ----------
  useEffect(() => {
    if (level !== 4) return;
    (async () => {
      await play(VOICE.wellDone);
      setTimeout(async () => {
        await play(VOICE.byeBye);
        setTimeout(() => navigation.navigate("Home"), 1600);
      }, 1200);
    })();
  }, [level]);

  // -------------------- RENDER --------------------
  return (
    <ImageBackground source={IMG.bg} style={styles.bg} resizeMode="cover">
      {/* Simple top bar with back & level text */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backTxt}>←</Text>
        </TouchableOpacity>
        <Text style={styles.levelTxt}>Level {Math.min(level, 3)} / 3</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* LEVEL 1 — Ducks → Buckets */}
      {level === 1 && (
        <>
          {/* Buckets row */}
          {bucketXs.map((x, i) => (
            <Image
              key={`b-${i}`}
              source={IMG.bucket}
              style={{
                position: "absolute",
                left: x,
                top: S.bucketY,
                width: S.bucketW,
                height: S.bucketH,
              }}
              resizeMode="contain"
            />
          ))}

          {/* Ducks above buckets (float-in + bob) */}
          {DUCKS.map((src, i) => (
            <Animated.Image
              key={`d-${i}`}
              source={src}
              style={[
                styles.duck,
                {
                  width: S.duck,
                  height: S.duck,
                  transform: [
                    { translateX: duckPos[i].x },
                    { translateY: duckPos[i].y },
                    { translateY: bob }, // gentle bob
                  ],
                },
              ]}
              resizeMode="contain"
              {...responders[i].panHandlers}
            />
          ))}
        </>
      )}

      {/* LEVEL 2 — Feed the Duck (bread → duck) */}
      {level === 2 && (
        <>
          <Image
            source={IMG.duck2}
            style={{
              position: "absolute",
              left: l2DuckPos.x,
              top: l2DuckPos.y,
              width: S.duck * 1.1,
              height: S.duck * 1.1,
            }}
            resizeMode="contain"
          />
          <Animated.Image
            source={IMG.bread}
            style={[
              styles.draggable,
              {
                width: Math.round(S.duck * 0.6),
                height: Math.round(S.duck * 0.6),
                transform: [{ translateX: breadPos.x }, { translateY: breadPos.y }],
              },
            ]}
            resizeMode="contain"
            {...breadResponder.panHandlers}
          />
        </>
      )}

      {/* LEVEL 3 — Find Mummy (duck → mummy) */}
      {level === 3 && (
        <>
          <Image
            source={IMG.mummy}
            style={{
              position: "absolute",
              left: mummyTarget.x,
              top: mummyTarget.y,
              width: Math.round(S.duck * 1.3),
              height: Math.round(S.duck * 1.3),
            }}
            resizeMode="contain"
          />
          <Animated.Image
            source={IMG.duck1}
            style={[
              styles.draggable,
              {
                width: S.duck,
                height: S.duck,
                transform: [{ translateX: l3DuckAnim.x }, { translateY: l3DuckAnim.y }],
              },
            ]}
            resizeMode="contain"
            {...l3Responder.panHandlers}
          />
        </>
      )}

      {/* LEVEL 4 — Celebration 🎈 (animated emoji balloons for zero extra deps) */}
      {level === 4 && <BalloonsOverlay />}
    </ImageBackground>
  );
}

/**
 * 🎈 Simple, dependency-free balloon overlay using Animated.Text
 * (If you want true SVG balloons later, we can switch to react-native-svg in 2 mins.)
 */
function BalloonsOverlay() {
  const { width, height } = Dimensions.get("window");
  const y1 = useRef(new Animated.Value(height)).current;
  const y2 = useRef(new Animated.Value(height + 80)).current;
  const y3 = useRef(new Animated.Value(height + 160)).current;

  useEffect(() => {
    const rise = (val, delay) =>
      Animated.timing(val, { toValue: -120, duration: 2400, delay, useNativeDriver: true }).start();
    rise(y1, 0);
    rise(y2, 200);
    rise(y3, 400);
  }, []);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.Text
        style={[styles.balloon, { left: width * 0.25, transform: [{ translateY: y1 }] }]}
      >
        🎈
      </Animated.Text>
      <Animated.Text
        style={[styles.balloon, { left: width * 0.50, transform: [{ translateY: y2 }] }]}
      >
        🎈
      </Animated.Text>
      <Animated.Text
        style={[styles.balloon, { left: width * 0.72, transform: [{ translateY: y3 }] }]}
      >
        🎈
      </Animated.Text>
      <View style={{ position: "absolute", top: height * 0.32, width: "100%", alignItems: "center" }}>
        <Text style={styles.wellDone}>Well done!</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, width: "100%", height: "100%" },

  topBar: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    height: 36,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 40,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  backTxt: { color: "#fff", fontSize: 18, fontWeight: "700" },
  levelTxt: { color: "#fff", fontSize: 16, fontWeight: "800" },

  duck: { position: "absolute" },
  draggable: { position: "absolute" },

  balloon: {
    position: "absolute",
    fontSize: 64,
    textShadowColor: "#0008",
    textShadowRadius: 6,
  },
  wellDone: {
    fontSize: 36,
    color: "#fff",
    fontWeight: "800",
    textShadowColor: "#0008",
    textShadowRadius: 6,
  },
});
