import { FilesetResolver, GestureRecognizer, DrawingUtils } from '@mediapipe/tasks-vision';
import { HandGesture } from '../types';

let gestureRecognizer: GestureRecognizer | null = null;
let runningMode: 'IMAGE' | 'VIDEO' = 'VIDEO';

export const initializeVision = async () => {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
  );
  
  gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
      delegate: "GPU"
    },
    runningMode: runningMode,
    numHands: 1
  });
};

export const detectGesture = (videoElement: HTMLVideoElement): { 
  gesture: HandGesture, 
  landmarks: any[], 
  handedness: string 
} => {
  if (!gestureRecognizer) return { gesture: HandGesture.UNKNOWN, landmarks: [], handedness: '' };

  const nowInMs = Date.now();
  const results = gestureRecognizer.recognizeForVideo(videoElement, nowInMs);

  let currentGesture = HandGesture.UNKNOWN;
  let landmarks: any[] = [];
  let handedness = '';

  if (results.gestures.length > 0) {
    const categoryName = results.gestures[0][0].categoryName;
    const score = results.gestures[0][0].score;
    handedness = results.handedness[0][0].displayName;
    landmarks = results.landmarks[0];

    // Standard mappings
    if (categoryName === 'Closed_Fist') currentGesture = HandGesture.CLOSED_FIST;
    else if (categoryName === 'Open_Palm') currentGesture = HandGesture.OPEN_PALM;
    else if (categoryName === 'Pointing_Up') currentGesture = HandGesture.POINTING_UP;
    else if (categoryName === 'Thumb_Up') currentGesture = HandGesture.THUMB_UP;
    else if (categoryName === 'Thumb_Down') currentGesture = HandGesture.THUMB_DOWN;
    else if (categoryName === 'Victory') currentGesture = HandGesture.VICTORY;
    
    // Custom Logic for "Pinch/Grab" (if index tip and thumb tip are very close)
    if (landmarks.length > 0) {
      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];
      const distance = Math.sqrt(
        Math.pow(thumbTip.x - indexTip.x, 2) + 
        Math.pow(thumbTip.y - indexTip.y, 2)
      );
      
      // If fingers are pinching (and not a fist)
      if (distance < 0.05 && currentGesture !== HandGesture.CLOSED_FIST) {
        currentGesture = HandGesture.PINCH;
      }
    }
  }

  return { gesture: currentGesture, landmarks, handedness };
};
