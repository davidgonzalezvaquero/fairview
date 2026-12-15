import { useEffect, useState } from 'react';
import type { Navigation, NavigationLocation, NavigationPort } from '../ports/NavigationPort';

export interface NavigationState {
  /** Absent until the port connects. */
  readonly navigation?: Navigation;
  readonly location?: NavigationLocation;
}

export const useNavigation = (port: NavigationPort): NavigationState => {
  const [state, setState] = useState<NavigationState>({});

  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;
    void port.connect().then((navigation) => {
      if (!active) return;
      unlisten = navigation.listen((location) => setState({ navigation, location }));
      setState({ navigation, location: navigation.location() });
    });
    return () => {
      active = false;
      unlisten?.();
    };
  }, [port]);

  return state;
};
