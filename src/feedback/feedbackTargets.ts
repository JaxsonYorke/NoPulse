import { NavigationContext } from '@react-navigation/native';
import { ComponentRef, RefObject, useContext, useEffect, useRef, useState } from 'react';
import type { View } from 'react-native';

// Anything that can report where it is on screen: a View, a Text, an Image.
type ViewInstance = ComponentRef<typeof View>;

// Feedback mode lets the person point at a thing in the app. Pieces that can be pointed at register themselves here with a
// plain name ("A course row"). The names are fixed words, never the course, grade or person shown, because the comment goes
// into a public GitHub issue.
type Target = { name: string; view: ViewInstance };

const targets = new Set<Target>();

// Put the returned ref on the component's outer view. It only counts while the screen is in front, because earlier screens
// stay mounted behind it.
export function useFeedbackTarget(
  name: string,
  existingRef?: RefObject<ViewInstance | null>,
  // The bottom tab buttons sit in the tab bar, where each button's "focused" means its own tab, so they always count.
  ignoreFocus = false,
) {
  const ownRef = useRef<ViewInstance>(null);
  const ref = existingRef ?? ownRef;
  // Not useIsFocused: text and icons are also drawn outside any screen (pop-ups, the pointing layer), where it would throw.
  const navigation = useContext(NavigationContext);
  const [isFocused, setIsFocused] = useState(() => navigation?.isFocused() ?? true);
  useEffect(() => {
    if (!navigation) return;
    const stopFocus = navigation.addListener('focus', () => setIsFocused(true));
    const stopBlur = navigation.addListener('blur', () => setIsFocused(false));
    return () => {
      stopFocus();
      stopBlur();
    };
  }, [navigation]);
  useEffect(() => {
    if ((!isFocused && !ignoreFocus) || !ref.current) return;
    const target: Target = { name, view: ref.current };
    targets.add(target);
    return () => {
      targets.delete(target);
    };
  }, [name, isFocused, ignoreFocus, ref]);
  return ref;
}

export type TargetRectangle = { name: string; x: number; y: number; width: number; height: number };

function measure(target: Target) {
  return new Promise<TargetRectangle | null>((resolve) => {
    target.view.measureInWindow((x, y, width, height) => {
      resolve(width > 0 && height > 0 ? { name: target.name, x, y, width, height } : null);
    });
  });
}

// The smallest registered piece that contains the point, or null when the point is on bare screen.
export async function findTargetAt(pointX: number, pointY: number): Promise<TargetRectangle | null> {
  const rectangles = (await Promise.all([...targets].map(measure))).filter((rectangle) => rectangle !== null);
  const hits = rectangles.filter(
    (rectangle) =>
      pointX >= rectangle.x &&
      pointX <= rectangle.x + rectangle.width &&
      pointY >= rectangle.y &&
      pointY <= rectangle.y + rectangle.height,
  );
  hits.sort((a, b) => a.width * a.height - b.width * b.height);
  return hits[0] ?? null;
}
