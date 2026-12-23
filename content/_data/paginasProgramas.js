// Página oficial de cada programa o campaña y, si se pudo verificar, la
// imagen de su logo real, que la página /revision/titular/ carga en vivo
// desde el sitio de origen (no se copia al repo). Solo datos verificados;
// si falta `url` se usa `oficial.url` de la colección (badges.js).
const S3 = "https://s3.eu-west-2.amazonaws.com/wagggs.prod/images/";
module.exports = {
  diadelpensamiento: { url: "https://www.wagggs.org/en/what-we-do/world-thinking-day/" },
  libredeseryo: {
    url: "https://free-being-me.com/",
    logo: "https://free-being-me.com/wp-content/themes/freebeingme/assets/img/new-logo-2.png"
  },
  surfsmart: {
    url: "https://www.wagggs.org/en/what-we-do/surf-smart-20/",
    logo: S3 + "Surf-Smart-Badge-Feb2021.width-500.png"
  },
  girlpowerednutrition: {
    url: "https://www.wagggs.org/en/what-we-do/girl-powered-nutrition/",
    logo: S3 + "Nutrition_Badge_transparent_b.2e16d0ba.fill-500x500-c100.png"
  }
};
