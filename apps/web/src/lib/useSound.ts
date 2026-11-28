import { useEffect, useState } from "react";
import { isSoundOn, onSoundChange, setSound } from "./sound";

export function useSoundSetting(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(isSoundOn());
  useEffect(() => onSoundChange(setOn), []);
  return [on, setSound];
}
