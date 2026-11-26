export type Ingredient = { search: string; name: string; optionId: string; amount: string; unit: string };

export const ingredients: Ingredient[] = [
  { search: 'wheat flour', name: 'Wheat flour, white, all-purpose, self-rising, enriched', optionId: 'autocomplete-option-wheat-flour-white-all-purpose-self-rising-enriched', amount: '100', unit: 'g' },
  { search: 'milk', name: 'Milk, whole, 3.25% milkfat, without added vitamin A and vitamin D', optionId: 'autocomplete-option-milk-whole-325-milkfat-without-added-vitamin-a-and-vitamin-d', amount: '50', unit: 'g' },
  { search: 'almonds', name: 'Nuts, almonds', optionId: 'autocomplete-option-nuts-almonds', amount: '25', unit: 'g' },
];
