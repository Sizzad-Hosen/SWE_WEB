import React, {
  createContext,
  type ComponentType,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  hasRecoveryHash,
  normalizeLegacyHash,
  pathForRoute,
  routeFromPath,
  seedHistory,
  stackFromPath,
  writeRoute,
  type RouteEntry,
} from '../navigation/paths';

type Navigation = {
  navigate: (name: string, params?: any) => void;
  replace: (name: string, params?: any) => void;
  goBack: () => void;
  canGoBack: () => boolean;
  reset: (state: { routes: RouteEntry[]; index?: number }) => void;
  setParams: (params: any) => void;
  popToTop: () => void;
};

export type NativeStackScreenProps<ParamList, RouteName extends keyof ParamList> = {
  navigation: Navigation;
  route: { key: string; name: RouteName; params: ParamList[RouteName] };
};

const ParentNavigationContext = createContext<Navigation | null>(null);

let legacyHashNormalized = false;

export function NavigationContainer({ children }: { children: ReactNode }) {
  if (!legacyHashNormalized && typeof window !== 'undefined') {
    normalizeLegacyHash();
    legacyHashNormalized = true;
  }
  return <>{children}</>;
}

type ScreenDefinition = {
  name: string;
  component: ComponentType<any>;
  initialParams?: any;
  options?: any;
};

function Screen(_props: ScreenDefinition) {
  return null;
}

function Navigator({
  children,
  initialRouteName,
  screenOptions: _screenOptions,
  syncUrl = true,
}: any) {
  const parentNavigation = useContext(ParentNavigationContext);
  const definitions = useMemo(
    () =>
      React.Children.toArray(children)
        .filter(React.isValidElement)
        .map((child) => (child as ReactElement<ScreenDefinition>).props),
    [children],
  );
  const names = useMemo(() => definitions.map((definition) => definition.name), [definitions]);
  const initial = initialRouteName ?? definitions[0]?.name;
  const [stack, setStack] = useState<RouteEntry[]>(() =>
    syncUrl ? stackFromPath(window.location.pathname, names, initial) : [{ name: initial }],
  );
  const current = stack[stack.length - 1];

  useEffect(() => {
    if (!definitions.some((definition) => definition.name === current?.name)) {
      setStack([{ name: initial }]);
    }
  }, [definitions, current?.name, initial]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [current?.name, stack.length]);

  useEffect(() => {
    if (!syncUrl) return;
    normalizeLegacyHash();
    const next = stackFromPath(window.location.pathname, names, initial);
    setStack(next);
    seedHistory(next, names);
  }, [initial, names, syncUrl]);

  useEffect(() => {
    if (!syncUrl) return;
    const onPopState = () => {
      if (hasRecoveryHash()) return;
      setStack(stackFromPath(window.location.pathname, names, initial));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [initial, names, syncUrl]);

  useEffect(() => {
    if (!syncUrl || !current) return;
    if (hasRecoveryHash()) return;
    const expected = pathForRoute(current);
    const actual = window.location.pathname.replace(/\/+$/, '') || '/';
    const normalizedExpected = expected.replace(/\/+$/, '') || '/';
    if (actual !== '/' && !routeFromPath(actual, names)) {
      return;
    }
    if (actual !== normalizedExpected) {
      writeRoute(current, 'replace');
    }
  }, [current, initial, names, syncUrl]);

  const navigation = useMemo<Navigation>(
    () => ({
      navigate(name, params) {
        setStack((routes) => {
          const top = routes[routes.length - 1];
          if (top?.name === name && JSON.stringify(top?.params) === JSON.stringify(params)) {
            return routes;
          }
          const next = { name, params };
          if (syncUrl) writeRoute(next, 'push');
          return [...routes, next];
        });
      },
      replace(name, params) {
        const next = { name, params };
        setStack((routes) => [...routes.slice(0, -1), next]);
        if (syncUrl) writeRoute(next, 'replace');
      },
      goBack() {
        setStack((routes) => {
          if (routes.length > 1) {
            const next = routes.slice(0, -1);
            if (syncUrl) writeRoute(next[next.length - 1], 'replace');
            return next;
          }
          parentNavigation?.goBack();
          return routes;
        });
      },
      canGoBack() {
        return stack.length > 1 || Boolean(parentNavigation?.canGoBack());
      },
      reset(state) {
        const routes = state.routes?.length ? state.routes : [{ name: initial }];
        setStack(routes);
        const active = routes[state.index ?? routes.length - 1];
        if (syncUrl) writeRoute(active, 'replace');
      },
      setParams(params) {
        setStack((routes) => {
          const next = [
            ...routes.slice(0, -1),
            {
              ...routes[routes.length - 1],
              params: { ...routes[routes.length - 1].params, ...params },
            },
          ];
          if (syncUrl) writeRoute(next[next.length - 1], 'replace');
          return next;
        });
      },
      popToTop() {
        setStack((routes) => {
          const next = routes.slice(0, 1);
          if (syncUrl && next[0]) writeRoute(next[0], 'replace');
          return next;
        });
      },
    }),
    [initial, parentNavigation, stack.length, syncUrl],
  );

  const definition =
    definitions.find((item) => item.name === current?.name) ?? definitions[0];
  if (!definition) return null;
  const Component = definition.component;
  const route = {
    key: `${definition.name}-${stack.length}`,
    name: definition.name,
    params: current?.params ?? definition.initialParams,
  };

  return (
    <ParentNavigationContext.Provider value={navigation}>
      <Component navigation={navigation} route={route} />
    </ParentNavigationContext.Provider>
  );
}

export function createNativeStackNavigator<_ParamList>() {
  return { Navigator, Screen };
}

export function useFocusEffect(effect: () => void | (() => void)) {
  useEffect(effect, [effect]);
}

export function useNavigation() {
  const navigation = useContext(ParentNavigationContext);
  if (!navigation) throw new Error('Navigation is unavailable outside a navigator.');
  return navigation;
}
