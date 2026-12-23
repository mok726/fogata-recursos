// Página oficial de cada programa o campaña y, si se pudo verificar, la
// imagen de su logo real, que la página /revision/titular/ carga en vivo
// desde el sitio de origen (no se copia al repo). Solo datos verificados;
// si falta `url` se usa `oficial.url` de la colección (badges.js).
const SHOP = "https://www.wagggs-shop.org/shop/img/";
module.exports = {
  diadelpensamiento: {
    url: "https://www.wagggs.org/en/what-we-do/world-thinking-day/",
    logo: SHOP + "2127WTDB_detail_845397.jpg"
  },
  todasporelplaneta: {
    logo: "https://s3.eu-west-2.amazonaws.com/wagggs.prod/images/GLACC_badge.width-294.png"
  },
  libredeseryo: {
    url: "https://campfire.wagggs.org/freebeingme",
    logo: "https://free-being-me.com/wp-content/themes/freebeingme/assets/img/new-logo-2.png"
  },
  surfsmart: {
    url: "https://www.wagggs.org/en/what-we-do/surf-smart-20/",
    logo: SHOP + "FHDigitalworld_432909.jpg"
  },
  girlpowerednutrition: {
    url: "https://www.wagggs.org/en/what-we-do/girl-powered-nutrition/",
    logo: SHOP + "Nutrition_146257.jpg"
  }
};
