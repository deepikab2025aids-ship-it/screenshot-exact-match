import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Expand, Pause, Play, RotateCcw, Rotate3D, Sparkles } from "lucide-react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

type CameraView = "showcase" | "front" | "rear" | "left" | "right" | "top" | "bottom";

const CAMERA_POSITIONS: Record<CameraView, [number, number, number]> = {
  showcase: [-3.35, 2.45, 4.35],
  front: [-4.7, 0.4, 0],
  rear: [4.7, 0.4, 0],
  left: [0, 0.55, 4.9],
  right: [0, 0.55, -4.9],
  top: [0, 5.2, 0.02],
  bottom: [0, -4.9, 0.02],
};

interface MotorTwinProps {
  actualRpm?: number | null;
}

function Bolt({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={[0.045, 0.045, 0.027, 20]} />
      <meshStandardMaterial color="#bdc6ca" metalness={0.88} roughness={0.26} />
    </mesh>
  );
}

function MotorModel({ shaftOn, rpm }: { shaftOn: boolean; rpm: number }) {
  const shaft = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!shaftOn || !shaft.current || rpm <= 0) return;
    shaft.current.rotation.x += (rpm * Math.PI * 2 * Math.min(delta, 0.05)) / 60;
  });

  const finAngles = Array.from({ length: 22 }, (_, index) => (index / 22) * Math.PI * 2);
  const coverBolts = Array.from({ length: 8 }, (_, index) => (index / 8) * Math.PI * 2);
  const lidBolts: [number, number, number][] = [
    [-0.76, 1.55, -0.31],
    [0.06, 1.55, -0.31],
    [-0.76, 1.55, 0.31],
    [0.06, 1.55, 0.31],
  ];
  const footXs = [-1.02, 0.95];
  const footZs = [-0.36, 0.36];

  return (
    <group position={[0, 0.04, 0]}>
      {/* Fixed stator and blue cast housing. The camera, not this group, moves. */}
      <mesh position={[0.02, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.77, 0.77, 2.58, 72, 1, false]} />
        <meshStandardMaterial color="#1269a4" metalness={0.44} roughness={0.34} />
      </mesh>

      {finAngles.map((angle, index) => {
        const radius = 0.795;
        return (
          <mesh
            key={`fin-${index}`}
            position={[0.03, Math.cos(angle) * radius, Math.sin(angle) * radius]}
            rotation={[angle, 0, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[2.15, 0.07, 0.13]} />
            <meshStandardMaterial
              color={index % 2 ? "#0d5f98" : "#1c78b4"}
              metalness={0.36}
              roughness={0.4}
            />
          </mesh>
        );
      })}

      {/* Raised end ribs and rear fan shroud. */}
      {[-1.02, -0.9, 1.03, 1.17].map((x, index) => (
        <mesh
          key={`body-rib-${index}`}
          position={[x, 0.04, 0]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.79, 0.79, 0.055, 64]} />
          <meshStandardMaterial color="#0d5f96" metalness={0.52} roughness={0.3} />
        </mesh>
      ))}

      <mesh position={[1.37, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.77, 0.77, 0.47, 64]} />
        <meshStandardMaterial color="#115d94" metalness={0.52} roughness={0.34} />
      </mesh>
      <mesh position={[1.63, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.68, 0.68, 0.12, 64]} />
        <meshStandardMaterial color="#0b5487" metalness={0.61} roughness={0.31} />
      </mesh>
      <mesh position={[1.71, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <torusGeometry args={[0.54, 0.025, 12, 64]} />
        <meshStandardMaterial color="#93a9b5" metalness={0.87} roughness={0.25} />
      </mesh>

      {/* Front circular end shield, concentric machined steps and bearing collar. */}
      <mesh position={[-1.34, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.74, 0.74, 0.23, 72]} />
        <meshStandardMaterial color="#176ca5" metalness={0.55} roughness={0.3} />
      </mesh>
      <mesh position={[-1.48, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.62, 0.08, 72]} />
        <meshStandardMaterial color="#0c5d96" metalness={0.47} roughness={0.3} />
      </mesh>
      <mesh position={[-1.535, 0.04, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[0.23, 0.038, 18, 56]} />
        <meshStandardMaterial color="#c4cdd0" metalness={0.95} roughness={0.22} />
      </mesh>
      <mesh position={[-1.53, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.24, 0.24, 0.035, 56]} />
        <meshStandardMaterial color="#9ba8ad" metalness={0.88} roughness={0.24} />
      </mesh>

      {coverBolts.map((angle, index) => (
        <Bolt
          key={`shield-bolt-${index}`}
          position={[-1.48, 0.04 + Math.cos(angle) * 0.66, Math.sin(angle) * 0.66]}
          rotation={[0, 0, Math.PI / 2]}
        />
      ))}

      {/* Only the shaft group rotates; all housing geometry remains fixed. */}
      <group ref={shaft}>
        <mesh position={[-1.98, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.94, 48]} />
          <meshStandardMaterial color="#cbd2d4" metalness={0.72} roughness={0.27} />
        </mesh>
        <mesh position={[-2.44, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.145, 0.13, 0.11, 48]} />
          <meshStandardMaterial color="#d2d7d8" metalness={0.76} roughness={0.27} />
        </mesh>
        <mesh position={[-2.06, 0.165, 0]} castShadow>
          <boxGeometry args={[0.64, 0.028, 0.07]} />
          <meshStandardMaterial color="#e0e4e3" metalness={0.95} roughness={0.2} />
        </mesh>
      </group>

      {/* Terminal enclosure with a bolted lid and twin cable glands. */}
      <mesh position={[-0.34, 1.13, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.99, 0.58, 0.81]} />
        <meshStandardMaterial color="#1269a4" metalness={0.38} roughness={0.36} />
      </mesh>
      <mesh position={[-0.34, 1.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.03, 0.075, 0.85]} />
        <meshStandardMaterial color="#1a76b1" metalness={0.4} roughness={0.32} />
      </mesh>
      {lidBolts.map((position, index) => (
        <Bolt key={`lid-bolt-${index}`} position={position} />
      ))}
      {[-0.18, 0.2].map((x, index) => (
        <group key={`gland-${index}`} position={[x, 1.22, 0.43]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.105, 0.105, 0.14, 32]} />
            <meshStandardMaterial color="#b7c0c2" metalness={0.93} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.087, 0.019, 10, 32]} />
            <meshStandardMaterial color="#687980" metalness={0.9} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Four cast mounting pads with visible recessed bolt holes. */}
      {footXs.map((x, index) => (
        <mesh key={`foot-${index}`} position={[x, -0.91, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.82, 0.17, 1.05]} />
          <meshStandardMaterial color="#0e5c92" metalness={0.46} roughness={0.39} />
        </mesh>
      ))}
      {footXs.flatMap((x, xIndex) =>
        footZs.map((z, zIndex) => (
          <group key={`mount-hole-${xIndex}-${zIndex}`}>
            <mesh position={[x, -0.818, z]}>
              <cylinderGeometry args={[0.105, 0.105, 0.012, 32]} />
              <meshStandardMaterial color="#193747" metalness={0.35} roughness={0.58} />
            </mesh>
            <mesh position={[x, -0.809, z]}>
              <torusGeometry args={[0.105, 0.012, 8, 32]} />
              <meshStandardMaterial color="#9baab0" metalness={0.9} roughness={0.27} />
            </mesh>
          </group>
        )),
      )}

      {/* Small side joints and fasteners break up the cast housing surfaces. */}
      {[-0.62, 0.55].map((x, index) => (
        <group
          key={`side-joint-${index}`}
          position={[x, 0.08, 0.83]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.12, 0.12, 0.06, 32]} />
            <meshStandardMaterial color="#0b4e7e" metalness={0.58} roughness={0.31} />
          </mesh>
          <Bolt position={[0, 0, 0.035]} />
        </group>
      ))}
      <mesh position={[0.84, 0.38, 0.64]} rotation={[0, -0.12, 0.08]} castShadow>
        <boxGeometry args={[0.2, 0.37, 0.08]} />
        <meshStandardMaterial color="#ced5d5" metalness={0.92} roughness={0.23} />
      </mesh>
    </group>
  );
}

function CameraMover({
  view,
  controlsRef,
}: {
  view: CameraView;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const destination = useRef(new THREE.Vector3(...CAMERA_POSITIONS.showcase));
  const target = useRef(new THREE.Vector3(0, 0.1, 0));
  const active = useRef(false);

  useEffect(() => {
    destination.current.set(...CAMERA_POSITIONS[view]);
    target.current.set(0, view === "bottom" ? -0.1 : 0.1, 0);
    active.current = true;
  }, [view]);

  useFrame((_, delta) => {
    if (!active.current) return;
    const blend = 1 - Math.exp(-5 * Math.min(delta, 0.08));
    camera.position.lerp(destination.current, blend);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.lerp(target.current, blend);
      controls.update();
      if (
        camera.position.distanceTo(destination.current) < 0.025 &&
        controls.target.distanceTo(target.current) < 0.01
      ) {
        camera.position.copy(destination.current);
        controls.target.copy(target.current);
        controls.update();
        active.current = false;
      }
    } else {
      camera.lookAt(target.current);
    }
  });

  return null;
}

function SceneReady() {
  const { gl } = useThree();
  const marked = useRef(false);
  useFrame(() => {
    if (marked.current) return;
    marked.current = true;
    gl.domElement.parentElement?.setAttribute("data-scene-ready", "true");
  });
  return null;
}

export function MotorTwin({ actualRpm }: MotorTwinProps) {
  const [autoRotate, setAutoRotate] = useState(true);
  const [shaftOn, setShaftOn] = useState(true);
  const [demoRpm, setDemoRpm] = useState(720);
  const [view, setView] = useState<CameraView>("showcase");
  const [fullScreen, setFullScreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const measuredRpm =
    typeof actualRpm === "number" && Number.isFinite(actualRpm) ? actualRpm : null;
  const shownRpm = measuredRpm ?? demoRpm;

  useEffect(() => {
    const syncFullScreen = () => setFullScreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", syncFullScreen);
    return () => document.removeEventListener("fullscreenchange", syncFullScreen);
  }, []);

  const toggleFullScreen = async () => {
    if (!stageRef.current) return;
    if (document.fullscreenElement === stageRef.current) {
      await document.exitFullscreen();
    } else {
      await stageRef.current.requestFullscreen();
    }
  };

  return (
    <section className="twin-card" id="digital-twin" aria-labelledby="twin-title">
      <div className="section-heading twin-heading">
        <div>
          <p className="eyebrow">INSPECTION BAY · ASSET 04</p>
          <h2 id="twin-title">Digital twin</h2>
        </div>
        <span className="view-state">
          <span className="status-dot status-dot-blue" /> 360° inspection
        </span>
      </div>

      <div
        className="twin-fullscreen-shell"
        ref={stageRef}
        onContextMenu={(event) => event.preventDefault()}
      >
        <div className="twin-toolbar">
          <div className="view-presets" role="group" aria-label="Motor camera views">
            {(["front", "rear", "left", "right", "top", "bottom"] as const).map((name) => (
              <button
                className={`view-preset ${view === name ? "selected" : ""}`}
                type="button"
                key={name}
                aria-pressed={view === name}
                onClick={() => setView(name)}
              >
                {name[0]?.toUpperCase()}
                {name.slice(1)}
              </button>
            ))}
          </div>
          <div className="viewer-tools">
            <button
              className={`icon-button ${autoRotate ? "is-active" : ""}`}
              type="button"
              aria-label={autoRotate ? "Turn auto rotate off" : "Turn auto rotate on"}
              aria-pressed={autoRotate}
              onClick={() => setAutoRotate((current) => !current)}
              title="Auto-rotate camera"
            >
              <Rotate3D size={16} />
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label="Reset camera"
              onClick={() => setView("showcase")}
              title="Reset camera"
            >
              <RotateCcw size={16} />
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label={fullScreen ? "Exit full screen" : "Enter full screen"}
              onClick={() => void toggleFullScreen()}
              title={fullScreen ? "Exit full screen" : "Full screen"}
            >
              <Expand size={16} />
            </button>
          </div>
        </div>

        <div
          className={`motor-stage ${view === "bottom" ? "bottom-view" : ""}`}
          data-scene-ready="false"
        >
          <div className="scene-caption scene-caption-top">
            <span className="scene-caption-tag">
              <Sparkles size={12} /> PROCEDURAL MODEL
            </span>
            <span>BLUE INDUSTRIAL MOTOR · FRAME 04</span>
          </div>
          <Canvas
            shadows
            dpr={[1, 1.4]}
            camera={{ position: CAMERA_POSITIONS.showcase, fov: 36, near: 0.1, far: 100 }}
            gl={{ antialias: true, alpha: false, powerPreference: "low-power" }}
          >
            <color attach="background" args={["#eef2f4"]} />
            <ambientLight intensity={0.78} />
            <directionalLight
              position={[-3.5, 6, 5]}
              intensity={2.2}
              castShadow
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
              shadow-camera-left={-4}
              shadow-camera-right={4}
              shadow-camera-top={4}
              shadow-camera-bottom={-4}
            />
            <directionalLight position={[4, 2.5, -4]} intensity={1.2} color="#d8e9f4" />
            <Environment resolution={64}>
              <Lightformer intensity={2.1} position={[1, 4, 3]} scale={[7, 4, 1]} />
              <Lightformer
                intensity={1.5}
                color="#b9d8ec"
                position={[-4, 1, -2]}
                rotation-y={Math.PI / 2}
                scale={[7, 3, 1]}
              />
            </Environment>
            {view !== "bottom" && (
              <>
                <mesh position={[0, -1.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                  <planeGeometry args={[120, 120]} />
                  <meshStandardMaterial color="#e2e8eb" roughness={0.84} metalness={0.04} />
                </mesh>
                <ContactShadows
                  position={[0, -1.045, 0]}
                  opacity={0.31}
                  scale={5.5}
                  blur={2.4}
                  far={3.5}
                />
              </>
            )}
            <Suspense fallback={null}>
              <MotorModel shaftOn={shaftOn} rpm={shownRpm} />
            </Suspense>
            <OrbitControls
              ref={controlsRef}
              makeDefault
              enableDamping
              dampingFactor={0.075}
              enablePan
              screenSpacePanning
              enableRotate
              enableZoom
              minDistance={2.7}
              maxDistance={8.5}
              minPolarAngle={0.02}
              maxPolarAngle={Math.PI - 0.02}
              autoRotate={autoRotate}
              autoRotateSpeed={0.42}
            />
            <CameraMover view={view} controlsRef={controlsRef} />
            <SceneReady />
          </Canvas>
          <div className="scene-caption scene-caption-bottom">
            <span>Drag to orbit · scroll to zoom · right-click to pan</span>
            <span>
              HOUSING FIXED <i /> SHAFT INDEPENDENT
            </span>
          </div>
        </div>

        <div className="shaft-console">
          <div className="shaft-console-status">
            <span className={`shaft-indicator ${shaftOn ? "turning" : ""}`} />
            <div>
              <strong>Visual shaft animation</strong>
              <small>Rendering only · does not control the physical motor</small>
            </div>
          </div>
          <div className="rpm-control">
            <div className="rpm-label-row">
              <label htmlFor="demo-rpm">Shaft speed</label>
              <strong>
                {shownRpm.toLocaleString()} <small>RPM</small>
              </strong>
              {measuredRpm === null ? (
                <span className="demo-chip">DEMO RPM</span>
              ) : (
                <span className="actual-chip">MEASURED RPM</span>
              )}
            </div>
            <input
              id="demo-rpm"
              type="range"
              min="0"
              max="1800"
              step="30"
              value={measuredRpm ?? demoRpm}
              disabled={measuredRpm !== null}
              onChange={(event) => setDemoRpm(Number(event.target.value))}
              aria-label="Adjust demo shaft speed"
            />
            {measuredRpm === null && (
              <span className="range-ends">
                <span>0</span>
                <span>1,800 RPM</span>
              </span>
            )}
          </div>
          <button
            className={`shaft-toggle ${shaftOn ? "running" : "paused"}`}
            type="button"
            onClick={() => setShaftOn((current) => !current)}
          >
            {shaftOn ? <Pause size={15} /> : <Play size={15} />}
            {shaftOn ? "Stop visual shaft" : "Start visual shaft"}
          </button>
        </div>
      </div>
    </section>
  );
}
