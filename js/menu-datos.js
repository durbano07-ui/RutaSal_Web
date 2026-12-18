/*
  MENÚ DE RUTA SAL. Edita este archivo para cambiar la carta.

  - categorias: cada grupo de la carta (en el orden en que se muestran).
  - Cada plato tiene:
      nombre       Nombre del plato.
      descripcion  Texto corto (puede quedar vacío: "").
      precio       Número en dólares, por ejemplo 6.5  →  se muestra "$6.50".
                   Pon null si no quieres mostrar precio (se mostrará "Consultar").
      ejemplo      true = plato de muestra. Aparece con la etiqueta "Ejemplo".
                   BORRA o reemplaza todos los platos de ejemplo antes de publicar.
*/
window.MENU = {
  categorias: [
    {
      nombre: 'Platos típicos',
      platos: [
        {
          nombre: 'Fritada',
          descripcion: 'Nuestra especialidad. Acompañada de mote, tortillas, aguacate, ensalada fresca y nuestro infaltable ají casero.',
          precio: null
        },
        { nombre: 'Plato típico de ejemplo', descripcion: 'Reemplaza este texto por la descripción del plato.', precio: null, ejemplo: true },
        { nombre: 'Sopa del día (ejemplo)', descripcion: 'Reemplaza este texto por la descripción del plato.', precio: null, ejemplo: true }
      ]
    },
    {
      nombre: 'Bebidas',
      platos: [
        { nombre: 'Bebida caliente (ejemplo)', descripcion: 'Por ejemplo: café, chocolate o aguas aromáticas.', precio: null, ejemplo: true },
        { nombre: 'Jugo natural (ejemplo)', descripcion: 'Reemplaza este texto por los sabores disponibles.', precio: null, ejemplo: true }
      ]
    },
    {
      nombre: 'Minimarket',
      platos: [
        { nombre: 'Producto local (ejemplo)', descripcion: 'Por ejemplo: quesos, chocolates o embutidos de la zona.', precio: null, ejemplo: true }
      ]
    }
  ]
};
