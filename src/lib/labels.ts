import type { Order, OrderState, PayMethod } from '../data/types';

export const STATE_LABEL: Record<OrderState, string> = { pay: '입금 대기', ready: '배송 준비', ship: '배송 중', done: '배송 완료', cancel: '주문 취소', return: '반품 신청' };
/** 주문 하나의 상태 이름: 반품은 신청과 완료를 나눔 */
export const stateOf = (o: Order) => (o.returned ? '반품 완료' : STATE_LABEL[o.state]);
export const PAY_LABEL: Record<PayMethod, string> = { card: '신용카드', bank: '무통장 입금', phone: '휴대폰 결제' };

/** 취소된 주문의 처리 안내: 입금 전이었으면 환불할 돈이 없음 */
export const cancelNote = (o: Order) => (o.sellerCancel ? `판매자 취소(${o.sellerCancel})${o.unpaid ? '' : ' · 환불 접수'}` : o.unpaid === 'late' ? '입금 기한이 지나 자동 취소' : o.unpaid ? '입금 전 취소' : '환불 접수');
