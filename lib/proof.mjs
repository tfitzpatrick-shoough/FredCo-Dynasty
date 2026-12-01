import chromium from "@sparticuz/chromium";
import { chromium as playwright } from "playwright-core";
import { PDFDocument } from "pdf-lib";
export async function proof(html) {
  const browser = await playwright.launch({
    executablePath: await chromium.executablePath(),
    args: chromium.args,
    headless: true,
  });
  try {
    const page = await browser.newPage();
    await page.route("**/*", (route) => route.abort());
    await page.setContent(html);
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 850 });
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        )
      )
        throw Error("Mobile proof overflows");
    }
    const sheets = await page.locator("section").count();
    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
    });
    const pages = (await PDFDocument.load(pdf)).getPageCount();
    if (pages !== sheets || pages < 8 || pages > 10)
      throw Error("Print proof needs layout review: " + pages + " pages");
    return pdf;
  } finally {
    await browser.close();
  }
}
