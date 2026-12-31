// 입력 검사 훅: 한 번 벗어난 칸부터 입력할 때마다 다시 검사, 제출하면 모든 칸 검사
import { useCallback, useState } from 'react';
import type { ChangeEvent } from 'react';

/** value는 앞뒤 공백을 뗀 값, all은 입력한 그대로(비밀번호처럼 공백도 따져야 하면 all을 씀) */
export type Rule<V> = (value: string, all: V) => string;

export function useForm<V extends Record<string, string>>(initial: V, rules: Partial<Record<keyof V, Rule<V>>>) {
  const [values, setValues] = useState<V>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof V, boolean>>>({});

  const errorOf = (k: keyof V, vals: V = values) => rules[k]?.(String(vals[k] ?? '').trim(), vals) || '';
  const error = (k: keyof V) => (touched[k] ? errorOf(k) : '');

  const set = useCallback((k: keyof V, v: string) => setValues(s => ({ ...s, [k]: v })), []);
  const touch = (k: keyof V) => setTouched(t => ({ ...t, [k]: true }));

  /** Field 컴포넌트에 넘길 속성 묶음 */
  const bind = (k: keyof V & string, format?: (v: string) => string) => ({
    id: k,
    value: values[k],
    error: error(k),
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(k, format ? format(e.target.value) : e.target.value),
    onBlur: () => { if (values[k] || touched[k]) touch(k); },
  });

  /** 모든 칸(또는 고른 칸)을 검사하고 틀린 칸 이름을 돌려줌 */
  const validate = (keys: (keyof V)[] = Object.keys(rules) as (keyof V)[]) => {
    setTouched(t => ({ ...t, ...Object.fromEntries(keys.map(k => [k, true])) }));
    return keys.filter(k => errorOf(k));
  };

  return { values, setValues, set, touch, touched, error, errorOf, bind, validate };
}

/** 틀린 첫 칸으로 커서 옮기기 */
export const focusFirst = (ids: (string | number | symbol)[]) => {
  if (ids.length) document.getElementById(String(ids[0]))?.focus();
};
