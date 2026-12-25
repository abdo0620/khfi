// Travel advice, written by hand and checked against the sources at the end in December 2026. Look at it again every few months.
window.KHFI_ADVICE = {
  // who: shown to these travellers only. Without it, everyone sees the item.
  groups: [
    { id: 'help', title: 'Emergency numbers', call: [['Police, in cities', '190'], ['Ambulance and fire', '150'], ['Gendarmerie, outside cities', '177']], items: ['From a landline, dial 19 for the police and 15 for an ambulance.', 'Outside big cities an ambulance can take long. A taxi to a private clinic may be faster.'] },
    { id: 'alone', title: 'On your own', items: [
      'Send someone at home your plan and hotel names, and tell your hotel when you leave for a hike or the desert.',
      'Arrive in a new city by daylight, and ask your riad to meet you at the nearest gate. Old towns are mazes at night.',
      'Look as if you know the way. If you are lost, ask a shopkeeper or a family, not someone who comes up to you.',
      'Never leave a drink out of your sight.',
      'Do not hike alone in remote places.'] },
    { id: 'women', title: 'Women on their own', items: [
      'Many women travel alone here and enjoy it, but unwanted comments are common. You owe no one an answer.',
      'If someone follows you, walk into a busy shop or towards a family and ask for help. People will step in.',
      'Loose clothes that cover shoulders and knees bring less attention. A headscarf is your choice.',
      'Book rooms with recent reviews by women, and take a taxi back after dark.'] },
    { id: 'meet', title: 'Fun and meeting people', items: [
      'Join something small: a cooking class, a surf lesson, a pottery workshop or a day trip. It is the easiest way to meet people.',
      'Hostels and small riads often eat together. Ask for the shared table.',
      'Go to the hammam. Men and women bathe apart or at different hours, so going alone is normal.',
      'Learn four words: salam (hello), shukran (thank you), la shukran (no thank you), bslama (goodbye).'] },
    { id: 'tricks', title: 'Common tricks', items: [
      '“This street is closed” is almost always untrue. Keep walking.',
      'A real guide wears an official badge. Say no kindly to everyone else who offers to lead you.',
      'A guide earns a share of what you buy in the shops they choose. You never have to buy.',
      'Agree the price before a photo, henna, a ride or a tour, not after.',
      'Watch your card when you pay. Double charges happen.'] },
    { id: 'move', title: 'Getting around', items: [
      'Petit taxis stay inside one city. Ask for the meter. If the driver refuses, agree the price first.',
      'Grand taxis run between towns and share six seats. Ask another passenger what the seat costs.',
      'Trains link Tangier, Casablanca, Rabat, Fes and Marrakech. Buses reach the rest.',
      'Avoid driving at night outside cities. Roads are poorly lit, and mountain roads are steep and narrow.'] },
    { id: 'money', title: 'Money', items: [
      'Carry small notes. Many shops, taxis and small hotels take cash only and have no change.',
      'You may not take more than 2,000 dirhams out of Morocco, so change back what is left before you fly.',
      'Keep big notes and your passport apart from the money you use in the street.'] },
    { id: 'health', title: 'Health', items: [
      'Drink sealed bottled water or treat your water, and be careful with ice.',
      'Do not touch stray dogs, cats or monkeys. If you are bitten or scratched, wash it and see a doctor the same day: rabies is present.',
      'Take insurance that covers hiking or water sports. Clinics often ask for payment first.'] },
    { id: 'respect', title: 'Law and respect', items: [
      'Most mosques are open to Muslims only. Hassan II Mosque in Casablanca has guided visits for everyone.',
      'Ask before you photograph people. Never photograph soldiers, police or border posts.',
      'Drugs are illegal, even small amounts. So is flying a drone without a permit; it can be taken from you.',
      'Same-sex relations are against the law, and kissing in public can cause trouble for any couple.',
      'In Ramadan, do not eat, drink or smoke in the street by day. In 2027 it is expected from about 8 February to 8 March.'] },
    { id: 'wild', title: 'Mountains, desert and sea', items: [
      'Hire a licensed guide for the mountains. On Toubkal a local guide is compulsory; you can hire one in Imlil.',
      'Go into the dunes with a local driver or camel guide. Take water, a hat and a warm layer: nights are cold.',
      'Dry riverbeds can flood fast. Leave them if rain is near.',
      'The Atlantic has strong currents and many beaches have no lifeguard. Swim where local families swim.'] },
  ],
  regions: {
    tangier: ['Tangier port and station attract people offering to guide you. Have your hotel’s name ready and take a taxi from the rank.', 'Rabat is one of the calmest big cities to walk in, a good first stop on your own.', 'Casablanca is big and busy. Use taxis between districts after dark.'],
    chefchaouen: ['Chefchaouen is small and relaxed, which makes it easy on your own.', 'You will be offered kif (cannabis) in the Rif. It is illegal: say no and walk on.', 'The way to the Akchour waterfalls is long. Start early and wear real shoes.'],
    fes: ['The medina of Fes is a maze of thousands of lanes. Save your riad’s location on an offline map before you go out.', 'When you hear “balak!”, step aside: a loaded donkey is coming.', 'Around the tanneries many people offer to lead you. An official half-day guide saves you the trouble.', 'In the east, near Oujda and Figuig, the Algerian border is closed. Never try to approach it.'],
    marrakech: ['Jemaa el-Fna is best at sunset, and also where pockets are picked. Keep your bag in front of you.', 'Agree the price before you let anyone put a snake or a monkey near you. Better still, walk on: the animals suffer.', 'Motorbikes use the medina lanes too. Walk on the right.', 'Mountain weather changes fast. Snow can close the high passes in winter.'],
    essaouira: ['Essaouira is calm, small and easy to walk, a favourite of solo travellers.', 'The wind is strong most afternoons: perfect for kites, cool for swimming. Bring a jacket.', 'Waves and currents are strong along this coast. Take a surf or kite lesson before you go in alone.'],
    merzouga: ['Book your camp directly or through your hotel, not with someone who stops your car on the road.', 'In summer the desert can pass 45 degrees. Autumn to spring is far better.', 'Sharing a camp or a camel ride with others is cheaper, and good company.', 'Keep away from the Algerian border, which is unmarked in places.'],
    agadir: ['Agadir beach is wide, clean and easy. Taghazout is where solo surfers meet.', 'In the Anti-Atlas villages are far apart. Fill the tank and carry water.', 'Swim only where others do: currents are strong at Legzira, Mirleft and Imsouane.'],
    dakhla: ['The status of Western Sahara is disputed, and your embassy may be able to help little here. Read your government’s advice first.', 'Stay on the main coast road. There are minefields inland; the UK advises against all travel within 40 km of the military line called the Berm.', 'Expect police checkpoints. A few copies of your passport page save time.', 'Dakhla’s kite camps are social and good for solo travellers. Take a jacket: the wind hardly stops.'],
  },
  // On the card of every place of that kind.
  kinds: {
    gem: 'Few visitors come here, so phone signal and help may be far. Go by day, and tell your hotel where you are going.',
    history: 'Go in the morning, when it is quiet and cool. Guides at the door should show an official badge.',
    museum: 'Easy on your own, and a good place for the hot hours. Many museums close one day a week, so check first.',
    craft: 'Watch first and buy later. Start at about half the first price, smile, and walk away if you are not sure.',
    food: 'Sit at the stalls where local families eat, and ask the price before you order.',
    nature: 'Take water, good shoes and a charged phone. Go with someone if the path is remote, and be back before dark.',
    water: 'Choose a school with an instructor who goes in with you, and ask about insurance. Never go out alone.',
    ride: 'Check the helmet and the brakes, and look at how the animals are treated. Agree the price and the time first.',
    tour: 'Ask for a small group: it is cheaper alone and you meet people. Have the price and what it includes written down.',
    hammam: 'Men and women bathe apart or at different hours. Bring flip-flops, a towel and dry underwear, and keep valuables at the hotel.',
    fun: 'Good for a slow day. Call first: opening hours change with the season.',
  },
  sources: [['UK travel advice', 'https://www.gov.uk/foreign-travel-advice/morocco'], ['US travel advisory', 'https://travel.state.gov/en/international-travel/travel-advisories/morocco.html'], ['Canada', 'https://travel.gc.ca/destinations/morocco'], ['Australia', 'https://www.smartraveller.gov.au/destinations/africa/morocco'], ['Western Sahara, UK', 'https://www.gov.uk/foreign-travel-advice/western-sahara'], ['Wikivoyage', 'https://en.wikivoyage.org/wiki/Morocco']],
};
