# Cambios

## Sesión
- Al iniciar sesión, el botón pasa a **Cerrar sesión** (en todas las páginas).
- Nuevos endpoints: `/api/sesion` (quién está logueado) y `/api/logout`.
- `/api/login` ahora responde con un mensaje claro si falla la base, en vez de romperse.

## Modo edición (solo admin)
- Abajo aparece una barra **ADMIN** con el botón **✎ Editar página**.
- Todos los textos con borde punteado se editan haciendo clic. Enter termina, Ctrl+S guarda.
- En las ediciones 2024/2025/2026 está **Editar ternas**: nombres, candidatos, votos,
  ganador/empate/ganador oficial, agregar, quitar y ordenar ternas.
- **Guardar** publica para todos. **Descartar** deshace lo que no guardaste.
  **Restaurar original** vuelve la página a los textos del HTML.
- Lo editado se guarda en la tabla `contenido` de Neon. La API la crea sola
  la primera vez que guardás (o corré `node scripts/crear-tabla.js`).

## Otros
- Modo claro / oscuro con el botón ☀/☾ del header (se recuerda).
- Página `edicion-2026.html` nueva (antes estaba vacía), enlazada desde el inicio.
- Avisos en pantalla en lugar de `alert()`, favicon, header fijo en el inicio.

## Para agregar un texto editable nuevo
Ponele `data-edit="una-clave-unica"` al elemento (que no tenga otras etiquetas adentro).
