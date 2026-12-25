importRows(books[2]);
if (location.hash === "#personal") solo.open();
else if (location.hash === "#practice") pilot.act("start");
else if (location.hash === "#jan-work") janBoard();
else if (location.hash === "#january") startJanuary();
else if (location.hash === "#similar") startSimilar();
else if (location.hash === "#work") demoMonth();
else if (location.hash === "#team") teamHome();
else if (location.hash === "#client") openBook(2);
else if (location.hash === "#firm") practiceGo("firm");
else if (["#restaurant", "#automation"].includes(location.hash))
  startLive(location.hash === "#restaurant" ? "restaurant" : "email");
else {
  importRows(books[0]);
  Object.assign(books[0].items[0], {
    stage: 1,
    log: ["CA requested payment details"],
  });
  openBook(0);
}
window.addEventListener("hashchange", () => {
  if (location.hash === "#personal") solo.open();
  else if (location.hash === "#practice") pilot.act("start");
  else if (location.hash === "#jan-work") janBoard();
  else if (location.hash === "#january") startJanuary();
  else if (location.hash === "#similar") startSimilar();
  else if (location.hash === "#work") practiceGo("work");
  else if (location.hash === "#team") teamHome();
  else if (location.hash === "#client") openBook(2);
  else if (location.hash === "#firm") practiceGo("firm");
  else if (location.hash === "#restaurant") startLive("restaurant");
});
