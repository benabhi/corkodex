# Desarrollar Corkodex

La app es HTML, CSS y JavaScript sin compilar, en `app/`. La versión de Windows la envuelve con [Tauri](https://tauri.app), en `src-tauri/`, y la de Android con dos clases de Java sin bibliotecas, en `android/`.

```sh
npx serve app                      # abrirla en el navegador, solo para desarrollar
npx @tauri-apps/cli@2 build        # armar el instalador (en Windows)
npm i --no-save playwright && npx playwright install chromium
node test/corcho.js                # probar todo
node test/hilos.js                 # recuadros, nudos, PDF y papelera
node test/colores.js               # los cinco colores en todos los objetos, y los de antes intactos
node test/grabadora.js             # seguir un casete, cerrar con uno adentro, copias
node test/volumen.js               # volumen parejo en los casetes
node test/doble.js                 # doble clic que centra y acerca
node test/curvas.js                # puntos en líneas y flechas dibujadas
node test/duplicar.js              # copiar un cartón con todo lo que lleva
node test/celular.js               # celular, tablet, grabadora y casetes, con toques
android/armar.sh prueba            # armar la app de Android, con ANDROID_HOME apuntando al SDK
node test/varias.js                # elegir varias y deshacer, con el dedo
node test/deshacer.js              # todo lo que cambia el corcho deja «Deshacer» a mano
node test/sacar.js                 # sacar fichas del fichero, con el dedo
node test/guias.js                 # las guías al mover y al estirar
node test/esquina.js               # agrandar desde la esquina, con el dedo
node test/cordel.js                # el nombre del cordel, en su papelito
node test/broche.js                # el nudo quieto en el broche mientras se mueve la vista
node test/dedos.js                 # lugares chicos con el dedo, copia, pestaña del clip y brújula
node test/marcas.js                # la caja de marcas en el celular
node test/lugares.js               # nada cambia de lugar entre celular, tablet y compu
node test/celu.js                  # lo que cambia en Android, con un teléfono de mentira
node test/android.js               # la APK, en un teléfono conectado con adb
node test/teclado.js               # teclado, foco y lectores de pantalla
node test/fichero.js               # el fichero, y lo que viene de versiones viejas
node test/cine.js                  # los videos
node test/llega.js                 # archivos que se arrastran al corcho
node test/mano.js                  # elegir dónde va lo que se duplica o se saca
node test/juntos.js                # elegir varias cosas dibujadas
node test/cinta.js                 # girar y agrandar una cinta de papel
node test/lupa.js                  # la lupa y la cinta de papel
node test/adhesivos.js             # los adhesivos
node test/leer.js                  # el block al lado de un PDF, y anotar lo elegido
node test/marcadores.js            # marcadores de página en los PDF, y tamaño de sellos y adhesivos
node test/notas.js                 # notas pegadas en los PDF; «notas compu», «tablet», «celu» o «acostado» prueba uno solo
node test/notasync.js              # esas notas entre dos equipos; EN=drive usa Drive
node test/enlaces.js               # direcciones que se abren desde fichas y notas
node test/nudos.js                 # cada hilo llega justo a su chinche
node test/corchos.js               # varios corchos, y marcas en el cartón
node test/muestra.js               # la página de solo lectura
node test/nube.js                  # probar la sincronización con un GitHub de mentira
node test/drive.js                 # lo mismo con un Google Drive de mentira; EN=drive hace que hojas, bolsillo y sobrenube usen Drive
node test/mudanza.js               # pasar un corcho de GitHub a Drive y al revés, con otro equipo
node test/cuenta.js                # iniciar sesión en Google
node test/idiomas.js               # los seis idiomas: que no falte nada y que todo entre, en cada pantalla
node test/ayuda.js                 # el libro de ayuda, en cada equipo y en cada idioma
node test/buscar.js                # el buscador, y buscar dentro de un PDF
node test/ejemplo.js               # el corcho de ejemplo
node test/ruidos.js                # que cada cosa tenga su sonido
node test/sobre.js                 # los sobres
node test/sobrenube.js             # un sobre que llega igual al otro equipo
node test/hojas.js                 # que sincronizar no haga hojas de más
node test/bolsillo.js              # guardar en la nube al esconder la app en el celular
node test/salirse.js               # las marcas grandes no se salen de su papel
node test/frases.js                # enlaces con nombre, «Descargar» y banderitas
node test/clip.js                  # sacar una ficha de un clip
node test/libreta.js               # el block en pantalla completa en el teléfono
node test/barra.js                 # que la barra del lector de PDF entre siempre, con y sin el block
node test/novedades.js             # la tabla con las novedades
node test/fotos.js                 # rehacer las imágenes del README; «grilla ayuda» rehace una sola
```

## La sincronización

`app/sincro.js` es el motor: sabe qué cambió acá y en los otros equipos, y cómo juntarlo. Cada servicio es un transporte aparte, `app/github.js` y `app/drive.js`, y `app/nube.js` pone las ventanas. Cuando un corcho pasa de un servicio al otro, en el de antes queda un aviso (`p.mud`) para que los demás equipos dejen de guardar ahí.

Los identificadores de Google están en `app/cuenta.js` y no son secretos. El de escritorio pide además una clave, que se pone al compilar: es el secreto `GOOGLE_SECRETO` del repo. Sin ella la app funciona, pero no inicia sesión en Google en Windows.

## Los textos

Todo texto que se ve pasa por `tr('…')`, o por ``tr`Con ${n}` `` si lleva un dato adentro. El texto escrito en el código es solo la clave: lo que se muestra sale de `app/idiomas/`, un archivo por idioma, también para el español. Un texto nuevo se agrega con la misma clave en los seis, y `node test/idiomas.js` avisa si falta alguno o si no entra en su lugar.

El español de la app es neutro y de «tú», sin frases coloquiales. Lo que escribe la persona no se traduce nunca. Las demás pruebas usan el idioma `base`, que muestra las claves (`test/base.js`).

Al subir a `main` una versión nueva en `src-tauri/`, GitHub compila el instalador, lo prueba en Windows y lo publica con las notas de `docs/notas/X.Y.Z.md`. Después, `herramientas/anunciar.sh X.Y.Z` lo firma y lo anuncia en `docs/windows.json`, que es lo que miran las apps instaladas.
