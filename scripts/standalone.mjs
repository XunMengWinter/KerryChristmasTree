import { readFile, writeFile, mkdir } from 'node:fs/promises'

const read = (path) => readFile('dist/' + path, 'utf8')
const inline = async (file, type) =>
  'data:' + type + ';base64,' + (await readFile('dist/' + file)).toString('base64')
const page = await read('index.html')
const [, js] = page.match(/<script[^>]+src="([^"]+\.js)"/)
const [, css] = page.match(/<link[^>]+href="([^"]+\.css)"/)
const license = await readFile('LICENSE', 'utf8')
const threeLicense = await readFile('node_modules/three/LICENSE', 'utf8')
const code = (await read(js)).replaceAll('./plaza.jpg', await inline('plaza.jpg', 'image/jpeg'))
const star = await inline('star.svg', 'image/svg+xml')
const styles = (await read(css)).replaceAll('../star.svg', star)
const html = page
  .replaceAll('./star.svg', star)
  .replace(/<link[^>]+href="[^"]+\.css"[^>]*>/, () => '<style>' + styles + '</style>')
  .replace(
    /<script[^>]+src="[^"]+\.js"[^>]*><\/script>/,
    () =>
      '<script type="module">\n/* KerryChristmasTree\n' +
      license +
      '\nThree.js\n' +
      threeLicense +
      '*/\n' +
      code.replaceAll('</script', '<\\/script') +
      '\n</script>',
  )
if (!html.includes('data:image/jpeg;base64,')) throw Error('Missing plaza texture')
await mkdir('output', { recursive: true })
await writeFile('output/Noel.html', html)
await writeFile('dist/LICENSE.txt', license)
await writeFile('dist/THREE-LICENSE.txt', threeLicense)
