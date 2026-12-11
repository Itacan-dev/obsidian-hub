"""Invoke the Files disposable vault host with a Tasks-only synthetic seed and observer."""
from pathlib import Path
src=(Path(__file__).resolve().parents[2]/'files-refinement/prototype/capture.py').read_text('utf8')
exec(compile(src.split("exec(compile(driver,'disposable-native-host'")[0],'files-setup','exec'))
driver=driver.replace("            local.write_text(fixturejs,'utf8')", """            sample=next(line for line in fixturejs.splitlines() if 'const linked=await runtime.createTask' in line)
            fixturejs=fixturejs.replace(sample,(report/'seed.cjs.txt').read_text('utf8')).replace('/Hub.md','/Forest survey.md')
            local.write_text(fixturejs,'utf8')""")
mode=next((m for m in ['large','actions','move','roundtrip'] if '--'+m in sys.argv),None)
if mode:
    output=here/(scheme+'-'+mode)
    output.mkdir(exist_ok=True)
    if mode=='large':
        driver=driver.replace("baseFontSize: 16","baseFontSize: 19")
    driver=driver.replace("""code+= (report/'native-tail.cjs.txt').read_text('utf8')""",f"""code+= (report/'native-tail.cjs.txt').read_text('utf8').split("    await snap('home',ht);")[0]+(report/'{mode}.cjs.txt').read_text('utf8')""")
exec(compile(driver,'disposable-native-host','exec'))
