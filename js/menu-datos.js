/*
  MENÚ DE RUTA SAL. Edita este archivo para cambiar la carta.

  - categorias: cada grupo de la carta, en el orden en que se muestran.
  - Cada plato tiene:
      nombre       Nombre del plato (también va en el mensaje del pedido por WhatsApp).
      descripcion  Texto corto (puede quedar vacío: '').
      precio       Número en dólares: 6.5 se muestra como "$6.50".
                   Con null se muestra "Precio a consultar".
      foto         Opcional. Imagen del plato, por ejemplo 'assets/img/plato-fritada.webp'.
      fotoTexto    Opcional. Descripción de la foto para personas que no pueden verla.

  Después de editarlo, sube en 1 el número de "js/menu-datos.js?v=2" en menu.html:
  así los visitantes ven la carta nueva y no la que guardó su navegador.

  Con un solo plato, la carta lo muestra en grande. Al añadir más pasa a cuadrícula;
  los filtros aparecen desde 2 categorías y el buscador grande desde 5 platos.
*/
window.MENU = {
  categorias: [
    {
      nombre: 'Platos típicos',
      platos: [
        {
          nombre: 'Fritada',
          descripcion: 'Nuestra especialidad. Acompañada de mote, tortillas, aguacate, ensalada fresca y nuestro infaltable ají casero.',
          precio: null,
          foto: 'assets/img/plato-fritada.webp',
          fotoTexto: 'Plato de fritada con mote'
        }
      ]
    }
  ]
};
