import { test } from '../fixtures/test';
import { ingredients } from '../data/ingredients';

test('Free demo: ingredient boundaries, popup, editing and cleanup', async ({ app }, testInfo) => {
  const recipeName = process.env.FLM_RECIPE_NAME || 'FLM QA Playwright';
  let ownsRecipe = false;
  const attach = testInfo.attach.bind(testInfo);

  try {
    await test.step('01 - UI login completed; open the reusable recipe', async () => {
      await app.recipes.openReusableRecipe(recipeName);
      await app.builder.assertDedicatedRecipe(recipeName);
      ownsRecipe = true;
      // Recover only this suite's known ingredients after an interrupted prior run.
      await app.builder.cleanUp();
      await app.builder.expectCount(0);
    });

    for (let i = 0; i < 2; i++) {
      await test.step(`02 - ${i + 1} ingredient(s): correct amount/unit and no demo popup`, async () => {
        await app.builder.addIngredient(ingredients[i]);
        await app.builder.setQuantity(ingredients[i]);
        await app.builder.expectCount(i + 1);
        await app.builder.expectNoDemoPopup();
        await app.builder.attachScreenshot(`${i + 1}-ingredients-no-popup`, attach);
      });
    }

    await test.step('03 - Third ingredient triggers the exact demo message', async () => {
      await app.builder.addIngredient(ingredients[2]);
      await app.builder.expectCount(3);
      await app.builder.expectDemoPopup();
      await app.builder.attachScreenshot('three-ingredient-demo-popup', attach);
    });

    await test.step('04 - Dismiss popup; ingredient quantities remain editable', async () => {
      await app.builder.dismissDemoPopup();
      await app.builder.setQuantity(ingredients[2]);
      for (const ingredient of ingredients) await app.builder.expectIngredient(ingredient);
      await app.builder.setQuantity(ingredients[0], '110');
      await app.builder.expectIngredient(ingredients[0], '110');
      await app.builder.setQuantity(ingredients[0]);
      await app.builder.attachScreenshot('editing-after-popup', attach);
    });

    await test.step('05 - Optional coverage: allergens are sourced from ingredients and shown on the label', async () => {
      await app.builder.saveIfDirty();
      await app.allergens.verifyIngredientAllergens();
      await app.builder.attachScreenshot('ingredient-allergens-in-compliance-map', attach);
      await app.builder.verifySavedIngredients(ingredients);
    });
  } catch (error) {
    await app.builder.attachScreenshot('failure-before-cleanup', attach).catch(() => {});
    throw error;
  } finally {
    if (ownsRecipe) {
      await test.step('06 - Remove suite ingredients; save and reload confirm empty recipe', async () => {
        await app.builder.cleanUp();
        await app.builder.attachScreenshot('cleanup-empty-recipe', attach);
      });
    }
  }
});
