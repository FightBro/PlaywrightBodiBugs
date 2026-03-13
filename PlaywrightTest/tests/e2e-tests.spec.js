
// Gruppe 4: End-to-End (E2E) Testing – Playwright
// Abdeckung aller 4 Leitfragen:
//
//   Leitfrage 1 → Warum weniger E2E-Tests?         (Test Suite erklärt es)
//   Leitfrage 2 → Welche Bugs nur E2E findet?       (Bug 1 + Bug 2 Tests)
//   Leitfrage 3 → Was ist Test-Flakiness?           (Flakiness Demo Test)
//   Leitfrage 4 → Auto-Waiting statt sleep()?       (User Journey Test)
//
// Setup:
//   npm init playwright@latest
//   npx playwright test e2e-tests.spec.js --headed


const { test, expect } = require('@playwright/test');
const path = require('path');

const PAGE_URL = 'file:///C:/Schule Spengergasse/3.Jahr/wmc/PlaywrightTest/demo-page.html';


// LEITFRAGE 2: Welche spezifischen Bugs kann ein E2E-Test
//             abfangen, die Unit-Tests übersehen würden?

test.describe('Leitfrage 2 – Bugs die nur E2E-Tests erkennen', () => {

  // BUG 1: Button ist unsichtbar (CSS: weißer Text auf weißem Hintergrund)
  // → Unit-Tests prüfen nur JavaScript-Logik, kein echtes DOM.
  //   Sie würden diesen Bug NIEMALS finden.
  // → E2E-Tests rendern die Seite im echten Browser → Bug sofort erkennbar!
  test('Bug 1: "Bestellung absenden"-Button muss lesbar sein (CSS-Bug)', async ({ page }) => {
    await page.goto(PAGE_URL);

    // Zur Checkout-Seite navigieren
    await page.locator('.add-to-cart').first().click();
    await page.locator('#cart-indicator').click();
    await page.locator('#to-checkout-btn').click();

    const button = page.locator('#buy-button');
    await expect(button).toBeVisible();

    // Textfarbe und Hintergrundfarbe aus dem gerenderten CSS auslesen
    const color   = await button.evaluate(el => getComputedStyle(el).color);
    const bgColor = await button.evaluate(el => getComputedStyle(el).backgroundColor);

    console.log(`  Textfarbe:        ${color}`);
    console.log(`  Hintergrundfarbe: ${bgColor}`);

    // Wenn beide gleich → Button ist für den Nutzer unsichtbar!
    // ✗ Dieser Test SCHLÄGT FEHL → E2E hat den CSS-Bug gefunden!
    expect(color, 'Textfarbe darf nicht gleich der Hintergrundfarbe sein → Button wäre unsichtbar!')
      .not.toBe(bgColor);
  });

  // BUG 2: Fehlermeldung "Zahlung fehlgeschlagen" wird beim Laden direkt angezeigt
  // → Logisch alles korrekt im JS-Code, aber das CSS setzt display:block statt none.
  // → Unit-Test: kein DOM → kein Bug erkennbar.
  // → E2E-Test: sieht die echte Seite → Bug gefunden!
  test('Bug 2: Fehlermeldung darf beim Öffnen der Kasse NICHT sichtbar sein', async ({ page }) => {
    await page.goto(PAGE_URL);

    await page.locator('.add-to-cart').first().click();
    await page.locator('#cart-indicator').click();
    await page.locator('#to-checkout-btn').click();

    // Beim Laden der Checkout-Seite: noch kein Fehler aufgetreten
    // ✗ Dieser Test SCHLÄGT FEHL → E2E hat den UI-Bug gefunden!
    await expect(
      page.locator('#checkout-error'),
      'Fehlermeldung sollte beim Start versteckt sein – CSS-Bug!'
    ).toBeHidden();
  });
});


// LEITFRAGE 3: Was ist Test-Flakiness und warum sind
//             E2E-Tests besonders anfällig dafür?

test.describe('Leitfrage 3 – Test Flakiness Demo', () => {

  //  SCHLECHTES BEISPIEL: Hardcodierte Pause (sleep)
  // Mal klappt's, mal nicht → unzuverlässig = "flaky"
  test('SCHLECHT (flaky): Mit hardcodierter Pause warten', async ({ page }) => {
    await page.goto(PAGE_URL);

    //  Hardcodierte Pause – SCHLECHTE PRAXIS!
    // Problem: Was wenn die Seite länger braucht? → Test schlägt fehl.
    // Problem: Was wenn sie schneller lädt?       → Wir verschwenden Zeit.
    await page.waitForTimeout(2000); // ← DAS ist eine hardcodierte Pause

    // Wir hoffen, dass nach 2 Sek. der Button da ist...
    const button = page.locator('.add-to-cart').first();
    await button.click();

    // Manchmal klappt das, manchmal nicht → FLAKY TEST!
    await expect(page.locator('#cart-indicator')).toContainText('1');
  });

  //  GUTES BEISPIEL: Auto-Waiting (Playwright wartet automatisch)
  // Playwright wartet bis zu 30 Sek. bis das Element ready ist → nie flaky!
  test('GUT (stabil): Mit Auto-Waiting auf Element warten', async ({ page }) => {
    await page.goto(PAGE_URL);

    // Kein sleep() nötig!
    // Playwright wartet automatisch, bis der Button im DOM, sichtbar und klickbar ist.
    await page.locator('.add-to-cart').first().click();

    // Playwright wartet bis der Text "1" im Warenkorb-Indikator erscheint
    await expect(page.locator('#cart-indicator')).toContainText('1');
  });
});


// LEITFRAGE 4: Die vollständige "User Journey"
//   Shop → Artikel hinzufügen → Warenkorb → Checkout → Bestätigung
//   Zeigt: Auto-Waiting statt sleep(), echter Browser, echte Klicks

test.describe('Leitfrage 4 – Vollständige User Journey (Auto-Waiting)', () => {

  test('User Journey: Shop → Warenkorb → Checkout → Bestellung bestätigt', async ({ page }) => {

    // ── SCHRITT 1: Shop öffnen ──
    await page.goto(PAGE_URL);
    // Playwright wartet automatisch bis die Seite geladen ist – kein sleep()!
    await expect(page.locator('h2')).toContainText('Produkte');

    // ── SCHRITT 2: Artikel in den Warenkorb legen ──
    await page.locator('.add-to-cart').first().click();

    // Auto-Waiting: Playwright wartet bis der Warenkorb-Zähler "1" zeigt
    await expect(page.locator('#cart-indicator')).toContainText('1');

    // ── SCHRITT 3: Zum Warenkorb navigieren ──
    await page.locator('#cart-indicator').click();
    // Playwright wartet bis der Checkout-Button erscheint
    await expect(page.locator('#to-checkout-btn')).toBeVisible();

    // Artikel im Warenkorb vorhanden?
    await expect(page.locator('.cart-item').first()).toBeVisible();

    // ── SCHRITT 4: Zur Kasse gehen ──
    await page.locator('#to-checkout-btn').click();
    await expect(page.locator('#checkout-page')).toBeVisible();

    // ── SCHRITT 5: Formulardaten eingeben ──
    await page.locator('#name').fill('Max Mustermann');
    await page.locator('#email').fill('max@beispiel.de');

    // ── SCHRITT 6: Bestellung absenden (auch wenn Button unsichtbar ist) ──
    // Hinweis: Dieser Klick klappt programmatisch trotz unsichtbarem Button.
    // Der E2E-Test in "Leitfrage 2" zeigt jedoch den visuellen Bug.
    await page.locator('#buy-button').click();

    // ── SCHRITT 7: Bestätigung prüfen ──
    // Playwright wartet automatisch bis "Bestellung bestätigt!" erscheint – kein sleep()!
    await expect(
      page.locator('#confirmation-heading'),
      'Die Bestätigungsseite sollte "Bestellung bestätigt!" anzeigen'
    ).toContainText('Bestellung bestätigt!');

    console.log(' User Journey erfolgreich abgeschlossen!');
  });
});
