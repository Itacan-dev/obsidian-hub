import assert from 'node:assert/strict';
import path from 'node:path';

export async function inspect(page,scheme,out){
  const host=page.locator('#motion-specimen'), button=host.getByRole('button',{name:'Run test-only probe'});
  await page.getByLabel('Motion',{exact:true}).selectOption('System');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await button.evaluate(e=>e.click());
  const running=await host.locator('.motion-test-control').evaluate(e=>e.getAnimations().map(a=>[a.constructor.name,a.effect.getTiming().duration]));
  assert.ok(running.some(([type,ms])=>type==='Animation'&&ms===240));
  await page.emulateMedia({reducedMotion:'reduce'});await host.locator('.motion-test-control').waitFor({state:'detached'});
  assert.ok((await host.textContent()).includes('Effective Reduced'));
  await button.click();assert.ok((await host.textContent()).includes('guarded Web Animation skipped'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  assert.equal(await host.locator('.motion-test-control').count(),0);
  if(scheme==='Dark')await page.getByLabel('Motion',{exact:true}).selectOption('Reduced');
  await button.click();await host.locator('.motion-test-control').waitFor({state:'detached'});
  await host.locator('..').screenshot({path:path.join(out,'motion-'+scheme.toLowerCase()+'.png')});
  return {scheme,running,settled:await host.innerText()};
}
