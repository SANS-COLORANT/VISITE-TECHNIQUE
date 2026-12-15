/** Keep the active field visible in its own list, including Android edge-to-edge. */
import React, { createContext, forwardRef, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { FlatList, Keyboard, ScrollView, SectionList, TextInput } from 'react-native';

const KeyboardScrollContext = createContext(null);
const GAP = 18;

export function focusedFieldScrollDelta({ fieldTop, fieldHeight, viewportTop, viewportHeight, keyboardTop = Infinity, gap = GAP }) {
  if (![fieldTop, fieldHeight, viewportTop, viewportHeight].every(Number.isFinite) || fieldHeight <= 0 || viewportHeight <= 0) return 0;
  const top = viewportTop + gap;
  const bottom = Math.min(viewportTop + viewportHeight, keyboardTop) - gap;
  if (bottom <= top) return 0;
  if (fieldHeight > bottom - top) return Math.max(0, Math.ceil(fieldTop + fieldHeight - bottom));
  if (fieldTop + fieldHeight > bottom) return Math.ceil(fieldTop + fieldHeight - bottom);
  if (fieldTop < top) return Math.floor(fieldTop - top);
  return 0;
}

function assignRef(ref, value) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

function makeKeyboardList(Component) {
  return forwardRef(function KeyboardList({ horizontal, onScroll, onLayout, onContentSizeChange, scrollEventThrottle, ...props }, forwardedRef) {
    const ref = useRef(null);
    const field = useRef(null);
    const offset = useRef(0);
    const timers = useRef([]);
    const keyboardTop = useRef(Keyboard.metrics?.()?.screenY ?? Infinity);
    const parent = useContext(KeyboardScrollContext);
    const reveal = useCallback(() => {
      const input = field.current?.current;
      const list = ref.current;
      if (horizontal || !input?.measureInWindow || input.isFocused?.() === false || !Number.isFinite(keyboardTop.current)) return;
      const responder = list?.getScrollResponder?.() || list;
      const viewport = list?.getNativeScrollRef?.() || responder?.getNativeScrollRef?.() || responder;
      if (!viewport?.measureInWindow) return;
      viewport.measureInWindow((_x, y, _w, h) => {
        input.measureInWindow((_ix, iy, _iw, ih) => {
          if (field.current?.current !== input || input.isFocused?.() === false) return;
          const delta = focusedFieldScrollDelta({ fieldTop: iy, fieldHeight: ih, viewportTop: y, viewportHeight: h, keyboardTop: keyboardTop.current });
          if (Math.abs(delta) < 2) return;
          const next = Math.max(0, offset.current + delta);
          if (list.scrollToOffset) list.scrollToOffset({ offset: next, animated: true });
          else responder.scrollTo?.({ y: next, animated: true });
        });
      });
    }, [horizontal]);
    const schedule = useCallback(() => {
      timers.current.forEach(clearTimeout);
      // The second measurement runs after the root/modal keyboard inset has laid out.
      timers.current = [setTimeout(reveal, 30), setTimeout(reveal, 220)];
    }, [reveal]);
    const controller = useMemo(() => ({
      focus(inputRef) { field.current = inputRef; keyboardTop.current = Keyboard.metrics?.()?.screenY ?? keyboardTop.current; schedule(); },
      blur(inputRef) { if (field.current === inputRef) field.current = null; },
      changed(inputRef) { if (field.current === inputRef) schedule(); },
    }), [schedule]);
    useEffect(() => {
      const show = Keyboard.addListener('keyboardDidShow', event => { keyboardTop.current = event?.endCoordinates?.screenY ?? Infinity; schedule(); });
      const frame = Keyboard.addListener('keyboardDidChangeFrame', event => { keyboardTop.current = event?.endCoordinates?.screenY ?? Infinity; schedule(); });
      const hide = Keyboard.addListener('keyboardDidHide', () => { keyboardTop.current = Infinity; timers.current.forEach(clearTimeout); });
      return () => { show.remove(); frame.remove(); hide.remove(); timers.current.forEach(clearTimeout); };
    }, [schedule]);
    const bindRef = useCallback(node => { ref.current = node; assignRef(forwardedRef, node); }, [forwardedRef]);
    return <KeyboardScrollContext.Provider value={horizontal ? parent : controller}>
      <Component {...props} horizontal={horizontal} ref={bindRef} removeClippedSubviews={props.removeClippedSubviews ?? false} scrollEventThrottle={scrollEventThrottle ?? 32}
        onScroll={event => { offset.current = event.nativeEvent.contentOffset.y; onScroll?.(event); }}
        onLayout={event => { onLayout?.(event); schedule(); }}
        onContentSizeChange={(w, h) => { onContentSizeChange?.(w, h); schedule(); }} />
    </KeyboardScrollContext.Provider>;
  });
}

export const KeyboardAwareScrollView = makeKeyboardList(ScrollView);
export const KeyboardAwareFlatList = makeKeyboardList(FlatList);
export const KeyboardAwareSectionList = makeKeyboardList(SectionList);

export const KeyboardAwareTextInput = forwardRef(function KeyboardInput({ onFocus, onBlur, onChangeText, onContentSizeChange, onSelectionChange, ...props }, forwardedRef) {
  const ref = useRef(null);
  const context = useContext(KeyboardScrollContext);
  const bindRef = useCallback(node => { ref.current = node; assignRef(forwardedRef, node); }, [forwardedRef]);
  useEffect(() => () => context?.blur(ref), [context]);
  return <TextInput {...props} ref={bindRef}
    onFocus={event => { onFocus?.(event); context?.focus(ref); }}
    onBlur={event => { context?.blur(ref); onBlur?.(event); }}
    onChangeText={value => { onChangeText?.(value); context?.changed(ref); }}
    onContentSizeChange={event => { onContentSizeChange?.(event); context?.changed(ref); }}
    onSelectionChange={event => { onSelectionChange?.(event); context?.changed(ref); }} />;
});
KeyboardAwareTextInput.State = TextInput.State;
