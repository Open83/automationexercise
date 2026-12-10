import { test, expect } from './fixtures/ui.fixture.js';

import { ProductsPage } from '../pages/ProductsPage.js';
import { CartPage } from '../pages/CartPage.js';
import { CheckoutPage } from '../pages/CheckoutPage.js';


// ==================================================
// AUTHENTICATED SESSION
// ==================================================

test.use({
  storageState: 'storageState.json'
});


// ==================================================
// CHECKOUT TESTS
// ==================================================

test.describe('Checkout', () => {

  // Every test here uses the same pre-authenticated account (storageState), and a
  // user's cart lives on the server. With fullyParallel, two tests can land in
  // different workers against the same cart: one test's beforeEach empties the cart
  // while the other is mid-checkout, and a placed order empties the cart for both.
  // Run this file's tests one after another in a single worker.
  test.describe.configure({ mode: 'default' });

  // ==================================================
  // BEFORE EACH TEST
  // ==================================================

  test.beforeEach(async ({ page }) => {

    // Open home page
    await page.goto('/', {
      waitUntil: 'domcontentloaded',
      timeout: 20000
    });

    await expect(
      page.getByText('Logged in as', {
        exact: false
      })
    ).toBeVisible({
      timeout: 10000
    });


    // --------------------------------------------------
    // OPEN CART
    // --------------------------------------------------

    await page.goto('/view_cart', {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });


    // --------------------------------------------------
    // CHECK WHETHER CART HAS PRODUCTS
    // --------------------------------------------------

    const cartTable = page.locator(
      '#cart_info_table'
    );

    const cartProductRows = page
      .locator('#cart_info_table tbody tr')
      .filter({
        has: page.locator(
          'a[href*="product_details"]'
        )
      });


    // --------------------------------------------------
    // CLEAR EXISTING CART
    // --------------------------------------------------

    // The cart page shows either the cart table or an "empty cart" section.
    // Wait for one of them so the row count below is read from a loaded page.
    await expect(
      cartTable.or(page.locator('#empty_cart:visible'))
    ).toBeVisible({
      timeout: 20000
    });

    let remainingRows = await cartProductRows.count();

    while (remainingRows > 0) {

      await cartProductRows
        .first()
        .locator('.cart_quantity_delete')
        .click();

      // Web-first assertion: the row count must really drop by one.
      remainingRows -= 1;

      await expect(
        cartProductRows
      ).toHaveCount(remainingRows, {
        timeout: 15000
      });
    }


    // --------------------------------------------------
    // RETURN TO HOME
    // --------------------------------------------------

    await page.goto('/', {
      waitUntil: 'domcontentloaded',
      timeout: 20000
    });

    await expect(
      page.getByText('Logged in as', {
        exact: false
      })
    ).toBeVisible({
      timeout: 10000
    });

  });


  // ==================================================
  // TEST 1
  // COMPLETE FULL ORDER
  // ==================================================

  test(
    'should complete a full order as a logged-in user',
    async ({ page }) => {

      const productsPage =
        new ProductsPage(page);

      const cartPage =
        new CartPage(page);

      const checkoutPage =
        new CheckoutPage(page);


      // Open products
      await productsPage.goto();


      // Add product
      await productsPage.addProductToCartByIndex(0);


      // Close added-to-cart modal
      await productsPage
        .closeAddedModalAndContinueShopping();


      // Open cart
      await productsPage.goToCart();


      // Verify exactly one product
      const cartProductRows = page
        .locator('#cart_info_table tbody tr')
        .filter({
          has: page.locator(
            'a[href*="product_details"]'
          )
        });

      await expect(
        cartProductRows
      ).toHaveCount(1, {
        timeout: 15000
      });


      // Proceed to checkout
      await cartPage.proceedToCheckout();


      // Add comment and place order
      await checkoutPage
        .addOrderCommentAndPlaceOrder(
          'Please deliver in the evening.'
        );


      // Fill payment details
      await checkoutPage.fillPaymentDetails({
        name: 'QA Tester',
        cardNumber: '4111111111111111',
        cvc: '123',
        month: '05',
        year: '2027'
      });


      // Verify order
      await expect(
        checkoutPage.successMessage
      ).toBeVisible({
        timeout: 30000
      });

    }
  );


  // ==================================================
  // TEST 2
  // VERIFY ORDER PRODUCTS
  // ==================================================

  test(
    'should show exactly the products that were added when reviewing the order',
    async ({ page }) => {

      const productsPage =
        new ProductsPage(page);

      const cartPage =
        new CartPage(page);

      const checkoutPage =
        new CheckoutPage(page);


      // Open products
      await productsPage.goto();


      // Add product
      await productsPage.addProductToCartByIndex(2);


      // Close added-to-cart modal
      await productsPage
        .closeAddedModalAndContinueShopping();


      // Open cart
      await productsPage.goToCart();


      // Verify exactly one product in cart
      const cartProductRows = page
        .locator('#cart_info_table tbody tr')
        .filter({
          has: page.locator(
            'a[href*="product_details"]'
          )
        });

      await expect(
        cartProductRows
      ).toHaveCount(1, {
        timeout: 15000
      });


      // Proceed to checkout
      await cartPage.proceedToCheckout();


      // Verify review section
      await expect(
        checkoutPage.reviewOrderHeading
      ).toBeVisible({
        timeout: 15000
      });


      // Verify exactly one product in review
      await expect(
        checkoutPage.reviewOrderProductRows
      ).toHaveCount(1, {
        timeout: 15000
      });

    }
  );

});