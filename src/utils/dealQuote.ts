export type DealStatus = 'QUOTED' | 'ACCEPTED' | 'INSPECTION' | 'READY_TO_SHIP' | 'SHIPPED' | 'DELIVERED' | 'DISPUTED' | 'COMPLETED' | 'CANCELLED';
export type DealMode = 'STANDARD' | 'ASSURANCE';
export const NEXT_DEAL_STATUS: Record<DealStatus, DealStatus[]> = {
  QUOTED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['INSPECTION', 'READY_TO_SHIP', 'CANCELLED', 'DISPUTED'],
  INSPECTION: ['READY_TO_SHIP', 'CANCELLED', 'DISPUTED'],
  READY_TO_SHIP: ['SHIPPED', 'DELIVERED', 'DISPUTED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'DISPUTED'],
  DELIVERED: ['COMPLETED', 'DISPUTED'],
  DISPUTED: ['INSPECTION', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function calculateDealQuote(salePrice: number, successFeePct: number, assuranceCharge: number, shippingCharge: number) {
  if (![salePrice, successFeePct, assuranceCharge, shippingCharge].every(Number.isFinite) ||
      salePrice <= 0 || salePrice > 10000000 || successFeePct < 0 || successFeePct > 100 ||
      assuranceCharge < 0 || assuranceCharge > 10000000 || shippingCharge < 0 || shippingCharge > 10000000) {
    throw new Error('Enter valid non-negative amounts and a positive selling price; success fee must be 0–100%.');
  }
  const salePaise = Math.round(salePrice * 100);
  const assurancePaise = Math.round(assuranceCharge * 100);
  const shippingPaise = Math.round(shippingCharge * 100);
  const feePaise = Math.round(salePaise * successFeePct / 100);
  return {
    salePrice: salePaise / 100, successFeePct, successFee: feePaise / 100,
    assuranceCharge: assurancePaise / 100, shippingCharge: shippingPaise / 100,
    buyerTotal: (salePaise + assurancePaise + shippingPaise) / 100,
    sellerNet: (salePaise - feePaise) / 100,
  };
}
