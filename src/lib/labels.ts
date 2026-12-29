import type { OrderState, PayMethod } from '../data/types';

export const STATE_LABEL: Record<OrderState, string> = { pay: '입금 대기', ready: '배송 준비', ship: '배송 중', done: '배송 완료', cancel: '주문 취소', return: '반품 신청' };
export const PAY_LABEL: Record<PayMethod, string> = { card: '신용카드', bank: '무통장 입금', phone: '휴대폰 결제' };
