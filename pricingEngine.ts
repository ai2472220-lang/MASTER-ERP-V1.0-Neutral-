/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SheetWidthProposal {
  selectedWidth: number;
  cartonsCount: number;
  waste: number;
  isCustom: boolean;
}

/**
 * Calculates the best roll/sheet width based on minimum waste.
 * Prefers width producing 2 cartons over 1.
 */
export function calculateBestSheetWidth(W: number, H: number): SheetWidthProposal {
  const standardWidths = [50, 55, 60, 65, 70];
  const widthForTwo = ((W + H) * 2) + 3;
  const widthForOne = (W + H) + 3;

  // Try fitting 2 cartons first (preferred for higher yield)
  const fitTwo = standardWidths.filter(s => s >= widthForTwo);
  if (fitTwo.length > 0) {
    const bestWidth = Math.min(...fitTwo);
    const waste = bestWidth - widthForTwo;
    return {
      selectedWidth: bestWidth,
      cartonsCount: 2,
      waste,
      isCustom: false
    };
  }

  // Fallback to fitting 1 carton
  const fitOne = standardWidths.filter(s => s >= widthForOne);
  if (fitOne.length > 0) {
    const bestWidth = Math.min(...fitOne);
    const waste = bestWidth - widthForOne;
    return {
      selectedWidth: bestWidth,
      cartonsCount: 1,
      waste,
      isCustom: false
    };
  }

  // Fallback to custom width if too large for standard widths
  return {
    selectedWidth: widthForOne,
    cartonsCount: 1,
    waste: 0,
    isCustom: true
  };
}

/**
 * General calculation for paper cost
 */
export function calculateCost(areaM2: number, paperWeightKg: number, kiloPrice: number): number {
  return areaM2 * paperWeightKg * kiloPrice;
}

/**
 * Calculates selling price given carton cost and markup (الزيادة)
 */
export function calculateSellingPrice(cost: number, markup: number): number {
  return cost + markup;
}

/**
 * Main calculator for Standard Method
 */
export function calculateStandardMethod(
  L: number,
  W: number,
  H: number,
  layerWeight: number,
  kiloPrice: number,
  quantity: number,
  markup: number,
  layersCount: number,
  faceType: string,
  laborPercent?: number,
  profitPercent?: number
) {
  // Box dimensions are the same for unfolded individual area
  const boxWidthCm = W + H + 3;
  const boxLengthCm = ((L + W) * 2) + 3;

  const boxWidthM = boxWidthCm / 100;
  const boxLengthM = boxLengthCm / 100;
  
  // مساحة الفردة (Individual box unfolded area)
  const unfoldedAreaM2 = boxWidthM * boxLengthM;

  // Convert paper weight from g/m² to kg/m²
  const paperWeightKg = layerWeight / 1000;

  // Calculate carton cost using core function
  const boxCost = calculateCost(unfoldedAreaM2, paperWeightKg, kiloPrice);

  // If laborPercent and profitPercent are passed, compute markup dynamically from active ERP settings
  let finalMarkup = markup;
  if (laborPercent !== undefined && profitPercent !== undefined) {
    const laborCost = boxCost * (laborPercent / 100);
    const profitAmount = (boxCost + laborCost) * (profitPercent / 100);
    finalMarkup = laborCost + profitAmount;
  }

  // Calculate selling prices using core function
  const sellingPrice = calculateSellingPrice(boxCost, finalMarkup);
  const thousandPrice = sellingPrice * 1000;
  const totalOrderPrice = sellingPrice * quantity;

  return {
    boxWidthCm,
    boxLengthCm,
    unfoldedAreaM2,
    boxCost,
    markup: finalMarkup,
    sellingPrice,
    thousandPrice,
    totalOrderPrice,
    layersCount,
    faceType
  };
}
