# Publicación y gobernanza en GitHub

El repositorio del equipo es `Jairo-lo/hangman-paradox-incubation`. Se usa visibilidad privada para el material del equipo y los identificadores de contacto. La rama de integración es `develop` y `main` recibe promociones desde `develop`.

## Protección esperada en ambas ramas

Exige dos aprobaciones de personas distintas del autor, revisión de Code Owners, resolución de conversaciones y los checks **Validación Docker** y **Origen de promoción** del flujo **CI**. Inhabilita pushes forzados y borrado de ramas. La verificación del origen exige que un PR a `main` provenga de `develop` del mismo repositorio.

La protección de ramas en un repositorio personal privado requiere un plan compatible. Los checks deben aparecer tras ejecutar CI con el primer push. Los Code Owners se resuelven cuando sus cuentas disponen de escritura en el repositorio. [Protección de ramas](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Code Owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)

## Colaboración

Los titulares y ramas se gestionan en la [matriz maestra](../specs/README.md#matriz-maestra). Si Janine requiere invitación por correo, abre **Settings → Collaborators → Add people** y usa el correo del equipo. Valida su login al aceptar y activa las rutas comentadas en [CODEOWNERS](../.github/CODEOWNERS).

## Comprobar el remoto

```powershell
gh repo view Jairo-lo/hangman-paradox-incubation
git ls-remote --heads origin main develop
gh run list --repo Jairo-lo/hangman-paradox-incubation --workflow CI
gh api repos/Jairo-lo/hangman-paradox-incubation/branches/main/protection
gh api repos/Jairo-lo/hangman-paradox-incubation/branches/develop/protection
```
