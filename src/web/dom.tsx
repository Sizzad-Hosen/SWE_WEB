import React, {
  Component,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

export type ImageSourcePropType = string | { uri?: string };
export type StyleProp<T = CSSProperties> = T | T[] | false | null | undefined;
export type ViewStyle = CSSProperties & Record<string, unknown>;
export type TextStyle = CSSProperties & Record<string, unknown>;
export type ImageStyle = CSSProperties & Record<string, unknown>;

class AnimatedValue {
  private value: number;
  private listeners = new Set<() => void>();

  constructor(value: number) {
    this.value = value;
  }
  setValue(value: number) {
    this.value = value;
    this.listeners.forEach((listener) => listener());
  }
  getValue() {
    return this.value;
  }
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  interpolate({
    inputRange,
    outputRange,
  }: {
    inputRange: number[];
    outputRange: Array<number | string>;
  }) {
    return new InterpolatedValue(this, inputRange, outputRange);
  }
}

class InterpolatedValue {
  constructor(
    private source: AnimatedValue,
    private input: number[],
    private output: Array<number | string>,
  ) {}
  getValue() {
    const current = this.source.getValue();
    let index = 0;
    for (let i = 0; i < this.input.length - 1; i += 1) {
      if (current >= this.input[i]) index = i;
    }
    const from = this.input[index] ?? 0;
    const to = this.input[index + 1] ?? from + 1;
    const progress = Math.max(0, Math.min(1, (current - from) / (to - from || 1)));
    const start = this.output[index] ?? 0;
    const end = this.output[index + 1] ?? start;
    if (typeof start === 'number' && typeof end === 'number') {
      return start + (end - start) * progress;
    }
    return progress < 0.5 ? start : end;
  }
  subscribe(listener: () => void) {
    return this.source.subscribe(listener);
  }
}

const isAnimated = (value: unknown): value is AnimatedValue | InterpolatedValue =>
  Boolean(value && typeof (value as any).getValue === 'function');

function flattenStyle(style: any): Record<string, any> {
  if (!style) return {};
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flattenStyle));
  return typeof style === 'object' ? { ...style } : {};
}

function collectAnimated(
  value: unknown,
  found = new Set<AnimatedValue | InterpolatedValue>(),
) {
  if (isAnimated(value)) found.add(value);
  else if (Array.isArray(value)) value.forEach((item) => collectAnimated(item, found));
  else if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => collectAnimated(item, found));
  }
  return [...found];
}

function useAnimatedStyle(style: any) {
  const values = useMemo(() => collectAnimated(style), [style]);
  const [, render] = useState(0);
  useEffect(() => {
    const unsubscribers = values.map((value) =>
      value.subscribe(() => render((n) => n + 1)),
    );
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [values]);
  return normalizeStyle(style);
}

function hexToRgba(color: string, opacity: number): string {
  const clean = color.trim().replace('#', '');
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
  }
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
  }
  return color;
}

const NON_DOM_STYLE_KEYS = new Set([
  'shadowColor',
  'shadowOffset',
  'shadowOpacity',
  'shadowRadius',
  'elevation',
  'includeFontPadding',
  'resizeMode',
]);

function normalizeStyle(input: any): CSSProperties {
  const source = flattenStyle(input);
  const result: Record<string, any> = {};
  const transforms: string[] = [];

  Object.entries(source).forEach(([key, raw]) => {
    if (NON_DOM_STYLE_KEYS.has(key)) return;
    const value = isAnimated(raw) ? raw.getValue() : raw;
    if (value === undefined) return;

    if (key === 'transform' && Array.isArray(value)) {
      value.forEach((entry) =>
        Object.entries(entry).forEach(([name, item]) => {
          const resolved = isAnimated(item) ? item.getValue() : item;
          if (name === 'translateX' || name === 'translateY') {
            transforms.push(
              `${name}(${typeof resolved === 'number' ? `${resolved}px` : resolved})`,
            );
          } else {
            transforms.push(`${name}(${resolved})`);
          }
        }),
      );
      return;
    }

    if (key === 'paddingHorizontal') {
      if (result.paddingLeft === undefined) result.paddingLeft = value;
      if (result.paddingRight === undefined) result.paddingRight = value;
      return;
    }
    if (key === 'paddingVertical') {
      if (result.paddingTop === undefined) result.paddingTop = value;
      if (result.paddingBottom === undefined) result.paddingBottom = value;
      return;
    }
    if (key === 'marginHorizontal') {
      if (result.marginLeft === undefined) result.marginLeft = value;
      if (result.marginRight === undefined) result.marginRight = value;
      return;
    }
    if (key === 'marginVertical') {
      if (result.marginTop === undefined) result.marginTop = value;
      if (result.marginBottom === undefined) result.marginBottom = value;
      return;
    }
    if (key === 'lineHeight' && typeof value === 'number' && value > 4) {
      result.lineHeight = `${value}px`;
      return;
    }
    if (key === 'textAlignVertical') {
      result.verticalAlign = value;
      return;
    }

    result[key] = value;
  });

  if (transforms.length) {
    result.transform = transforms.join(' ');
  }

  const hasBorderWidth =
    Number(source.borderWidth) > 0 ||
    Number(source.borderTopWidth) > 0 ||
    Number(source.borderRightWidth) > 0 ||
    Number(source.borderBottomWidth) > 0 ||
    Number(source.borderLeftWidth) > 0;

  if (hasBorderWidth && !result.borderStyle) {
    result.borderStyle = 'solid';
  }

  if (source.shadowColor || source.elevation) {
    const offset = source.shadowOffset ?? { width: 0, height: 3 };
    const opacity =
      typeof source.shadowOpacity === 'number'
        ? Math.min(0.28, Math.max(0.05, source.shadowOpacity))
        : 0.12;
    const radius = source.shadowRadius ?? Math.max(6, (Number(source.elevation) || 3) * 2.5);
    const color = source.shadowColor
      ? hexToRgba(String(source.shadowColor), opacity)
      : `rgba(23, 21, 26, ${opacity})`;
    result.boxShadow = `${offset.width ?? 0}px ${offset.height ?? 3}px ${radius}px ${color}`;
  }

  return result as CSSProperties;
}

const layoutStyle = (style: any): CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  ...normalizeStyle(style),
});

function stripDomProps(props: Record<string, any>) {
  const {
    accessibilityRole: _role,
    accessibilityState: _state,
    accessibilityHint: _hint,
    accessibilityLabel: _label,
    adjustsFontSizeToFit: _adjust,
    minimumFontScale: _minScale,
    showsVerticalScrollIndicator: _sv,
    showsHorizontalScrollIndicator: _sh,
    keyboardShouldPersistTaps: _kst,
    minimumZoomScale: _minZoom,
    maximumZoomScale: _maxZoom,
    centerContent: _cc,
    animationType: _anim,
    presentationStyle: _pres,
    hitSlop: _hs,
    activeOpacity: _ao,
    autoCapitalize: _ac,
    autoCorrect: _acorr,
    returnKeyType: _rkt,
    selectionColor: _sc,
    placeholderTextColor: _ptc,
    ...domProps
  } = props;
  return domProps;
}

type BasicProps = {
  children?: ReactNode;
  style?: any;
  testID?: string;
  pointerEvents?: string;
  [key: string]: any;
};

export function View({
  children,
  style,
  testID,
  pointerEvents,
  ...props
}: BasicProps) {
  const domProps = stripDomProps(props);
  return (
    <div
      data-testid={testID}
      style={{
        ...layoutStyle(style),
        pointerEvents: pointerEvents as any,
      }}
      {...domProps}
    >
      {children}
    </div>
  );
}

export const SafeAreaView = View;
export const KeyboardAvoidingView = View;

export function Text({
  children,
  style,
  numberOfLines,
  selectable,
  ...props
}: BasicProps) {
  const domProps = stripDomProps(props);
  const normalized = normalizeStyle(style);
  const lineStyle: CSSProperties = numberOfLines
    ? {
        display: '-webkit-box',
        WebkitLineClamp: numberOfLines,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }
    : {};
  return (
    <span
      style={{
        display: normalized.textAlign === 'center' ? 'block' : undefined,
        ...normalized,
        ...lineStyle,
        userSelect: selectable ? 'text' : undefined,
      }}
      {...domProps}
    >
      {children}
    </span>
  );
}

type PressableProps = {
  children?: ReactNode;
  style?:
    | StyleProp<Record<string, any>>
    | ((state: { pressed: boolean; hovered?: boolean; focused?: boolean }) => StyleProp<Record<string, any>>);
  onPress?: (...args: any[]) => void;
  onPressIn?: (...args: any[]) => void;
  onPressOut?: (...args: any[]) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityState?: { disabled?: boolean; selected?: boolean; checked?: boolean };
  [key: string]: any;
};

function PressableBase({
  children,
  style,
  onPress,
  onPressIn,
  onPressOut,
  disabled,
  accessibilityLabel,
  accessibilityState,
  ...props
}: PressableProps) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const domProps = stripDomProps(props);

  const resolved =
    typeof style === 'function' ? style({ pressed, hovered }) : style;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={accessibilityLabel}
      aria-selected={accessibilityState?.selected}
      aria-checked={accessibilityState?.checked}
      onClick={onPress}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onPointerDown={(e) => {
        if (!disabled) setPressed(true);
        onPressIn?.(e);
      }}
      onPointerUp={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={{
        padding: 0,
        backgroundColor: 'transparent',
        borderWidth: 0,
        borderStyle: 'none',
        cursor: disabled ? 'default' : 'pointer',
        textAlign: 'inherit',
        transition:
          'transform 140ms ease, opacity 140ms ease, box-shadow 180ms ease, background-color 180ms ease, border-color 180ms ease',
        ...layoutStyle(resolved),
      }}
      {...domProps}
    >
      {children}
    </button>
  );
}

export function Pressable(props: PressableProps) {
  return <PressableBase {...props} />;
}
export function TouchableOpacity(props: PressableProps) {
  return <PressableBase {...props} />;
}

function resolveImageSource(source: ImageSourcePropType | number | undefined) {
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object') return source.uri;
  return undefined;
}

export function Image({
  source,
  style,
  resizeMode = 'cover',
  onLoad,
  onLoadEnd,
  onError,
  ...props
}: any) {
  const domProps = stripDomProps(props);
  return (
    <img
      src={resolveImageSource(source)}
      style={{ ...normalizeStyle(style), objectFit: resizeMode }}
      onLoad={(e) => {
        onLoad?.(e);
        onLoadEnd?.(e);
      }}
      onError={(e) => {
        onError?.(e);
        onLoadEnd?.(e);
      }}
      {...domProps}
    />
  );
}

export function ScrollView({
  children,
  style,
  contentContainerStyle,
  horizontal,
  refreshControl,
  onScroll,
  ...props
}: BasicProps) {
  const domProps = stripDomProps(props);
  const handleScroll = onScroll
    ? (event: React.UIEvent<HTMLDivElement>) =>
        onScroll({
          ...event,
          nativeEvent: {
            contentOffset: {
              x: event.currentTarget.scrollLeft,
              y: event.currentTarget.scrollTop,
            },
          },
        })
    : undefined;
  return (
    <div
      style={{
        ...layoutStyle(style),
        overflowX: horizontal ? 'auto' : undefined,
        overflowY: horizontal ? 'hidden' : 'auto',
      }}
      onScroll={handleScroll}
      {...domProps}
    >
      {refreshControl}
      <div
        style={{
          ...layoutStyle(contentContainerStyle),
          flexDirection: horizontal
            ? 'row'
            : (normalizeStyle(contentContainerStyle).flexDirection ?? 'column'),
        }}
      >
        {children}
      </div>
    </div>
  );
}

type FlatListProps<T> = {
  data?: T[];
  renderItem: (info: { item: T; index: number }) => ReactNode;
  keyExtractor?: (item: T, index: number) => string;
  ListHeaderComponent?: ReactNode | ComponentType<any>;
  ListEmptyComponent?: ReactNode | ComponentType<any>;
  numColumns?: number;
  contentContainerStyle?: any;
  style?: any;
  [key: string]: any;
};

export function FlatList<T>({
  data = [],
  renderItem,
  keyExtractor,
  ListHeaderComponent,
  ListEmptyComponent,
  numColumns = 1,
  contentContainerStyle,
  style,
}: FlatListProps<T>) {
  return (
    <div style={layoutStyle(style)}>
      {typeof ListHeaderComponent === 'function' ? (
        <ListHeaderComponent />
      ) : (
        ListHeaderComponent
      )}
      <div
        style={{
          ...layoutStyle(contentContainerStyle),
          display: 'grid',
          gridTemplateColumns: `repeat(${numColumns}, minmax(0, 1fr))`,
        }}
      >
        {data.length ? (
          data.map((item: any, index: number) => (
            <React.Fragment key={keyExtractor?.(item, index) ?? index}>
              {renderItem({ item, index })}
            </React.Fragment>
          ))
        ) : typeof ListEmptyComponent === 'function' ? (
          <ListEmptyComponent />
        ) : (
          ListEmptyComponent
        )}
      </div>
    </div>
  );
}

type TextInputProps = BasicProps & {
  value?: string;
  onChangeText?: (value: string) => void;
  onSubmitEditing?: () => void;
  secureTextEntry?: boolean;
  multiline?: boolean;
  editable?: boolean;
  keyboardType?: string;
  placeholderTextColor?: string;
};

export class TextInput extends Component<TextInputProps> {
  private element: HTMLInputElement | HTMLTextAreaElement | null = null;
  focus = () => this.element?.focus();
  blur = () => this.element?.blur();
  render() {
    const {
      style,
      value,
      onChangeText,
      onSubmitEditing,
      secureTextEntry,
      multiline,
      editable = true,
      keyboardType,
      children: _children,
      accessibilityLabel,
      ...rest
    } = this.props;
    const domProps = stripDomProps(rest);
    const shared: any = {
      ...domProps,
      'aria-label': accessibilityLabel,
      value: value ?? '',
      disabled: !editable,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChangeText?.(event.target.value),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === 'Enter' && !multiline) onSubmitEditing?.();
      },
      style: {
        backgroundColor: 'transparent',
        border: 0,
        outline: 'none',
        width: '100%',
        ...normalizeStyle(style),
      },
      ref: (element: any) => {
        this.element = element;
      },
    };
    if (multiline) return <textarea {...shared} />;
    const isNumeric = keyboardType?.includes('number') || keyboardType === 'numeric';
    return (
      <input
        {...shared}
        type={
          secureTextEntry
            ? 'password'
            : keyboardType === 'email-address'
              ? 'email'
              : 'text'
        }
        inputMode={
          isNumeric
            ? 'numeric'
            : keyboardType === 'email-address'
              ? 'email'
              : undefined
        }
      />
    );
  }
}

export function Modal({
  visible = true,
  transparent,
  onRequestClose,
  children,
}: BasicProps & {
  visible?: boolean;
  transparent?: boolean;
  onRequestClose?: () => void;
}) {
  useEffect(() => {
    if (!visible) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onRequestClose?.();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [visible, onRequestClose]);

  if (!visible) return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        background: transparent ? 'transparent' : '#f6f4fa',
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

export function ActivityIndicator({
  size = 'small',
  color = '#54B948',
  style,
}: any) {
  const pixels = size === 'large' ? 32 : typeof size === 'number' ? size : 20;
  return (
    <span
      aria-label="Loading"
      style={{
        display: 'inline-block',
        width: pixels,
        height: pixels,
        border: `3px solid ${color}33`,
        borderTopColor: color,
        borderRadius: '50%',
        animation: 'nctb-spin .8s linear infinite',
        ...normalizeStyle(style),
      }}
    />
  );
}

export function RefreshControl({ refreshing: _refreshing, onRefresh: _onRefresh }: any) {
  return null;
}

export const StyleSheet = {
  create: <T extends Record<string, any>>(styles: T): T => styles,
  flatten: flattenStyle,
  hairlineWidth: 1,
  absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
};

export const Platform = {
  OS: 'web',
  select: <T,>(options: { web?: T; default?: T }) => options.web ?? options.default,
};

export const Dimensions = {
  get: (_dimension?: string) => ({
    width: window.innerWidth,
    height: window.innerHeight,
    scale: window.devicePixelRatio,
    fontScale: 1,
  }),
};

export function useWindowDimensions() {
  const [size, setSize] = useState(() => Dimensions.get());
  useEffect(() => {
    const update = () => setSize(Dimensions.get());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return size;
}

type AlertButton = { text?: string; style?: string; onPress?: () => void };
type AlertPayload = {
  id: number;
  title: string;
  message?: string;
  buttons: AlertButton[];
};

let alertSeq = 0;
let activeAlertListener: ((alert: AlertPayload | null) => void) | null = null;

export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    const normalizedButtons: AlertButton[] =
      buttons && buttons.length > 0 ? buttons : [{ text: 'ঠিক আছে' }];

    if (activeAlertListener) {
      alertSeq += 1;
      activeAlertListener({
        id: alertSeq,
        title,
        message,
        buttons: normalizedButtons,
      });
      return;
    }

    if (normalizedButtons.length === 1) {
      window.alert([title, message].filter(Boolean).join('\n\n'));
      normalizedButtons[0].onPress?.();
      return;
    }
    const confirmed = window.confirm([title, message].filter(Boolean).join('\n\n'));
    const action = confirmed
      ? normalizedButtons[normalizedButtons.length - 1]
      : normalizedButtons[0];
    action?.onPress?.();
  },
};

export function AlertHost() {
  const [current, setCurrent] = useState<AlertPayload | null>(null);

  useEffect(() => {
    activeAlertListener = setCurrent;
    return () => {
      if (activeAlertListener === setCurrent) {
        activeAlertListener = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!current) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const cancelBtn = current.buttons.find((b) => b.style === 'cancel');
        setCurrent(null);
        cancelBtn?.onPress?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current]);

  if (!current) return null;

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        backgroundColor: 'rgba(20, 16, 30, 0.56)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          backgroundColor: '#FFFFFF',
          borderRadius: 24,
          padding: 24,
          border: '1px solid #E4DFEC',
          boxShadow: '0 22px 48px rgba(24, 18, 40, 0.24)',
        }}
      >
        <div
          style={{
            fontSize: 18,
            fontWeight: 800,
            color: '#1E1A24',
            lineHeight: '25px',
          }}
        >
          {current.title}
        </div>

        {current.message ? (
          <div
            style={{
              marginTop: 10,
              fontSize: 14,
              lineHeight: '22px',
              color: '#534C5E',
              whiteSpace: 'pre-line',
            }}
          >
            {current.message}
          </div>
        ) : null}

        <div
          style={{
            marginTop: 22,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            gap: 10,
          }}
        >
          {current.buttons.map((button, index) => {
            const isCancel = button.style === 'cancel';
            const isDestructive = button.style === 'destructive';
            return (
              <button
                key={`${button.text ?? 'btn'}-${index}`}
                type="button"
                onClick={() => {
                  setCurrent(null);
                  button.onPress?.();
                }}
                style={{
                  minHeight: 42,
                  padding: '0 18px',
                  borderRadius: 14,
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                  border: isCancel ? '1px solid #DCD6E5' : 'none',
                  backgroundColor: isDestructive
                    ? '#DC2626'
                    : isCancel
                      ? '#F8F6FB'
                      : '#6D4EC9',
                  color: isCancel ? '#453E52' : '#FFFFFF',
                }}
              >
                {button.text ?? 'ঠিক আছে'}
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export const Linking = {
  openURL(url: string) {
    window.open(url, url.startsWith('http') ? '_blank' : '_self', 'noopener,noreferrer');
    return Promise.resolve();
  },
  getInitialURL() {
    return Promise.resolve(window.location.href);
  },
  addEventListener(_name: string, listener: ({ url }: { url: string }) => void) {
    const handler = () => listener({ url: window.location.href });
    window.addEventListener('popstate', handler);
    return { remove: () => window.removeEventListener('popstate', handler) };
  },
  canOpenURL(_url: string) {
    return Promise.resolve(true);
  },
  openSettings() {
    Alert.alert(
      'Browser Settings',
      'Website permissions (microphone, notifications, sound) browser address bar-এর lock/info icon থেকে পরিবর্তন করা যাবে।',
    );
    return Promise.resolve();
  },
};

export const AppState = {
  currentState: 'active',
  addEventListener(_name: string, listener: (state: string) => void) {
    const handler = () => listener(document.hidden ? 'background' : 'active');
    document.addEventListener('visibilitychange', handler);
    return { remove: () => document.removeEventListener('visibilitychange', handler) };
  },
};

export const Share = {
  async share({
    message,
    url,
    title,
  }: {
    message?: string;
    url?: string;
    title?: string;
  }) {
    const text = [message, url].filter(Boolean).join('\n');
    if (navigator.share) {
      await navigator.share({ title, text });
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      Alert.alert('Copied!', 'তথ্যটি clipboard-এ copy হয়েছে।');
    }
    return { action: 'sharedAction' };
  },
};

type Animation = {
  start: (callback?: (finished: { finished: boolean }) => void) => void;
  stop: () => void;
};

const animate = (
  value: AnimatedValue,
  config: { toValue: number; duration?: number },
): Animation => {
  let rafId = 0;
  let stopped = false;
  return {
    start(callback) {
      stopped = false;
      const startValue = value.getValue();
      const target = config.toValue;
      const duration = Math.max(16, Math.min(config.duration ?? 260, 1200));
      const startTime = performance.now();

      const step = (now: number) => {
        if (stopped) return;
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        value.setValue(startValue + (target - startValue) * eased);
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          callback?.({ finished: true });
        }
      };

      rafId = window.requestAnimationFrame(step);
    },
    stop() {
      stopped = true;
      window.cancelAnimationFrame(rafId);
    },
  };
};

const combine = (animations: Animation[], sequential: boolean): Animation => ({
  start(callback) {
    if (!sequential) {
      let remaining = animations.length;
      if (remaining === 0) {
        callback?.({ finished: true });
        return;
      }
      animations.forEach((item) =>
        item.start(() => {
          remaining -= 1;
          if (remaining === 0) callback?.({ finished: true });
        }),
      );
      return;
    }
    const run = (index: number) => {
      if (index >= animations.length) {
        callback?.({ finished: true });
        return;
      }
      animations[index].start((res) => {
        if (res.finished) run(index + 1);
      });
    };
    run(0);
  },
  stop() {
    animations.forEach((item) => item.stop());
  },
});

const loopAnimation = (animation: Animation): Animation => {
  let active = false;
  const runOnce = () => {
    if (!active) return;
    animation.start((res) => {
      if (active && res.finished) {
        runOnce();
      }
    });
  };
  return {
    start() {
      active = true;
      runOnce();
    },
    stop() {
      active = false;
      animation.stop();
    },
  };
};

function AnimatedView(props: BasicProps) {
  const style = useAnimatedStyle(props.style);
  return <View {...props} style={style} />;
}

function AnimatedText(props: BasicProps) {
  const style = useAnimatedStyle(props.style);
  return <Text {...props} style={style} />;
}

export const Animated = {
  Value: AnimatedValue,
  View: AnimatedView,
  Text: AnimatedText,
  timing: (value: AnimatedValue, config: any) => animate(value, config),
  spring: (value: AnimatedValue, config: any) =>
    animate(value, { ...config, duration: 280 }),
  sequence: (animations: Animation[]) => combine(animations, true),
  parallel: (animations: Animation[]) => combine(animations, false),
  loop: (animation: Animation) => loopAnimation(animation),
};
