// The cities of each region, in the order they are drawn. A place belongs to the nearest of them, up to REACH km away.
//   town | where it lies | name on the screen | photo in assets/places (empty: the region's own) | landscape of another region that fits better |
//   objects: two that fly / trees and buildings / people and animals / small things in front
window.KHFI_CITIES = (() => {
  const LIST = {
    tangier: `
      Tangier|-5.813 35.784|Tangier|cap-spartel||stork-fly gull-fly/lighthouse palm olive/fig-djellaba cat amphora fig-tea/mint-tea teapot oranges
      Tetouan|-5.373 35.573|Tetouan|tetouan-medina|chefchaouen|gull-fly stork-fly/olive arch-door palm/fig-jebala goat fig-tea cat/star-plate slippers jebala-hat
      Asilah|-6.038 35.462|Asilah|asilah-medina|essaouira|gull-fly stork-fly/blue-door palm blue-boat/fig-djellaba cat fig-kaftan gull/oranges mint-tea juice
      Rabat|-6.837 34.031|Rabat|kasbah-of-the-udayas||stork-fly gull-fly/palms arch-door olive/fig-kaftan stork amphora fig-djellaba/teapot oranges slippers
      Casablanca|-7.619 33.590|Casablanca|hassan-ii-mosque||gull-fly stork-fly/lighthouse palms palm/fig-djellaba surfboard fig-kaftan juice/mint-tea oranges slippers`,
    chefchaouen: `
      Chefchaouen|-5.262 35.169|Chefchaouen|blue-lanes||stork-fly gull-fly/blue-door cedar arch-door/fig-jebala cat goat macaque/jebala-hat slippers mint-tea
      Oued Laou|-5.093 35.450|Oued Laou|akchour-waterfalls||gull-fly stork-fly/blue-boat olive palm/fig-djellaba goat amphora fig-tea/oranges teapot jebala-hat
      Al Hoceima|-3.932 35.247|Al Hoceima|quemado-beach|tangier|gull-fly stork-fly/red-boat palm olive/fig-djellaba gull fig-amazigh surfboard/oranges juice mint-tea
      Nador|-2.933 35.168|Nador|cap-des-trois-fourches|essaouira|gull-fly stork-fly/lighthouse blue-boat palm/flamingo fig-djellaba stork fig-tea/teapot oranges star-plate`,
    fes: `
      Fes|-4.984 34.062|Fes|bab-boujloud||stork-fly gull-fly/fes-jar olive arch-door/fig-djellaba amphora fig-kaftan cat/fes-plate slippers teapot
      Meknes|-5.565 33.893|Meknes|volubilis||stork-fly gull-fly/arch-door olive palm/horseman stork fig-djellaba amphora/star-plate oranges mint-tea
      Ifrane|-5.107 33.528|Ifrane|cedre-gouraud-forest|chefchaouen|stork-fly gull-fly/cedar olive cedar/macaque fig-shepherd goat stork/jebala-hat teapot fes-plate
      Taza|-4.010 34.230|Taza|friouato-cave||stork-fly gull-fly/cedar fes-jar olive/fig-shepherd goat fig-amazigh macaque/clay-tagine drums mint-tea
      Midelt|-4.740 32.680|Midelt||marrakech|stork-fly gull-fly/cedar palm olive/fig-shepherd goat fig-amazigh amphora/ammonite trilobite teapot
      Oujda|-1.908 34.683|Oujda|||stork-fly gull-fly/palms arch-door olive/fig-djellaba darbuka fig-kaftan cat/oranges slippers mint-tea
      Saïdia|-2.225 35.082|Saïdia|camel-cave-zegzel|agadir|gull-fly stork-fly/palms blue-boat palm/surfboard fig-djellaba gull white-surfboard/oranges juice mint-tea`,
    marrakech: `
      Marrakech|-7.989 31.626|Marrakech|jemaa-el-fna||stork-fly gull-fly/lantern palms palm/fig-kaftan fig-djellaba iron-lantern darbuka/clay-tagine oranges slippers
      Imlil|-7.921 31.137|Imlil|imlil-and-toubkal||stork-fly gull-fly/cedar olive cedar/fig-shepherd goat fig-amazigh amphora/teapot jebala-hat clay-tagine
      Ourika|-7.805 31.378|Ourika|setti-fatma-waterfalls|fes|stork-fly gull-fly/olive palm cedar/fig-amazigh goat fig-tea amphora/clay-tagine oranges mint-tea
      Ouzoud|-6.714 32.014|Ouzoud|ouzoud-falls|fes|stork-fly gull-fly/olive palms cedar/macaque fig-shepherd goat fig-amazigh/mint-tea clay-tagine oranges
      Beni Mellal|-6.353 32.334|Beni Mellal|ain-asserdoun-spring|fes|stork-fly gull-fly/palm olive arch-door/fig-djellaba horseman stork fig-kaftan/oranges teapot slippers
      Ouarzazate|-6.906 30.920|Ouarzazate|kasbah-amridil||stork-fly gull-fly/palms palm arch-door/camel fig-drummer fig-desert amphora/dates drums iron-lantern`,
    essaouira: `
      El Jadida|-8.503 33.255|El Jadida||tangier|gull-fly stork-fly/red-boat palm olive/horseman gull fig-djellaba amphora/oranges mint-tea star-plate
      Loualidia|-9.034 32.731|Oualidia|oualidia-lagoon||gull-fly stork-fly/blue-boat palm red-boat/flamingo fig-djellaba stork gull/oysters juice oranges
      Safi|-9.239 32.298|Safi|||gull-fly stork-fly/fes-jar palm blue-boat/amphora fig-djellaba fig-kaftan gull/star-plate clay-tagine teapot
      Essaouira|-9.772 31.512|Essaouira|skala-ramparts||gull-fly stork-fly/red-boat argan2 blue-door/fig-gnawa surfboard gull fig-argan/drums juice oranges`,
    merzouga: `
      Merzouga|-4.012 31.099|Merzouga|erg-chebbi-by-camel||stork-fly gull-fly/palms palm lantern/camel fig-gnawa fig-desert iron-lantern/drums ammonite teapot
      Tinghir|-5.531 31.521|Tinghir|todra-gorge|marrakech|stork-fly gull-fly/palms palm olive/fig-amazigh goat fig-shepherd amphora/dates teapot clay-tagine
      Zagora|-5.837 30.328|Zagora|tamegroute-library-and-potters||stork-fly gull-fly/palms fes-jar palm/camel fig-sahrawi fig-drummer amphora/dates clay-tagine drums
      M'Hamid El Ghizlane|-5.724 29.827|M’Hamid|||stork-fly gull-fly/palm palms lantern/camel-rider fig-desert fig-sahrawi iron-lantern/teapot dates drums
      Fikīk|-1.230 32.115|Figuig|figuig-oasis||stork-fly gull-fly/palms arch-door palm/fig-djellaba goat fig-tea amphora/dates oranges mint-tea`,
    agadir: `
      Taghazout|-9.709 30.545|Taghazout|taghazout||gull-fly stork-fly/palms argan palm/surfboard white-surfboard fig-argan camel-rider/juice oranges mint-tea
      Agadir|-9.613 30.425|Agadir|agadir-beach||gull-fly stork-fly/palms argan2 blue-boat/camel-rider fig-djellaba surfboard gull/oranges juice clay-tagine
      Taroudant|-8.877 30.471|Taroudant|taroudant-ramparts|marrakech|stork-fly gull-fly/argan palms arch-door/horseman fig-argan amphora fig-djellaba/oranges slippers teapot
      Mirleft|-10.032 29.580|Mirleft|mirleft-beaches||gull-fly stork-fly/blue-boat argan palm/white-surfboard fig-amazigh gull goat/juice mint-tea oranges
      Sidi Ifni|-10.172 29.379|Sidi Ifni|legzira-beach||gull-fly stork-fly/palm red-boat goat-tree/fig-sahrawi surfboard gull fig-tea/oysters teapot oranges`,
    dakhla: `
      Tarfaya|-12.925 27.940|Tarfaya|tarfaya-and-casa-mar||gull-fly stork-fly/red-boat palm lighthouse/fig-sahrawi gull camel stork/oysters teapot dates
      Laayoune|-13.202 27.150|Laayoune||merzouga|stork-fly gull-fly/palms palm arch-door/camel fig-sahrawi fig-drummer iron-lantern/dates drums teapot
      Smara|-11.665 26.744|Smara|smara-old-town|merzouga|stork-fly gull-fly/arch-door palms palm/camel-rider fig-desert fig-sahrawi goat/teapot dates drums
      Boujdour|-14.484 26.126|Boujdour|||gull-fly stork-fly/lighthouse blue-boat palm/fig-sahrawi flamingo gull fig-tea/oysters mint-tea oranges
      Dakhla|-15.932 23.697|Dakhla|lagoon-kitesurfing||kite gull-fly/blue-boat palms palm/flamingo fig-sahrawi camel surfboard/oysters teapot juice`,
  };
  const all = {};
  for (const id in LIST) all[id] = LIST[id].trim().split('\n').map(l => { const [town, at, name, photo, scene, things] = l.trim().split('|'); return { town, at: at.split(' ').map(Number), name, photo, scene, things }; });
  return all;
})();
// The city a place belongs to.
window.KhfiCityOf = (id, p, reach = 45) => {
  let best = null, least = reach;
  for (const c of window.KHFI_CITIES[id]) {
    const { at } = c, d = Math.hypot((at[0] - p.at[0]) * 111.32 * Math.cos(at[1] * Math.PI / 180), (at[1] - p.at[1]) * 110.8);
    if (d < least) { least = d; best = c.town; }
  }
  return best;
};
