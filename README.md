# Mary Terminación

App para registrar lotes, prendas y clientes. Funciona en Android (APK) y en el navegador del PC, con los mismos datos.

## Probarla en desarrollo

```
npm install
npm run web
```

## Cuentas y seguridad (una sola vez)

1. En Firebase, abre **Authentication** y activa el método **Correo electrónico/contraseña**.
2. En **Usuarios**, crea una cuenta para cada persona. La app no permite registrarse.
3. Agrega el **UID** de cada usuario a la lista de `firestore.rules`.
4. Pega el contenido de `firestore.rules` en **Firestore > Reglas** y publica.

Para agregar a alguien después, repite los pasos 2 a 4.

## Generar el APK

```
npm run apk
```

Pide iniciar sesión en Expo. Al terminar muestra un enlace: ábrelo en el celular para descargar e instalar.

## Publicar la versión para PC

```
npm run publicar-web
```

Al terminar muestra la dirección de la página.
