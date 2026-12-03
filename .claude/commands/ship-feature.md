---
description: Schließt das aktuelle Feature ab – committen, pushen, PR öffnen, nach OK mergen
---

Schließe das aktuelle Feature ab:

1. Prüfe, dass wir NICHT auf `main` sind. Falls doch, stoppe und frag mich.
2. Committe alle Änderungen mit einer passenden Commit-Message.
3. Pushe den Branch und öffne mit `gh pr create` einen PR nach `main`.
4. Zeig mir den Diff und eine kurze Review: Gibt es ungewollte Änderungen?
5. Warte auf mein OK.
6. Dann: `gh pr merge --squash --delete-branch`, auf `main` wechseln, `git pull`.

Hinweise:

- Falls es nichts zu committen gibt, aber der Branch Commits hat, die noch nicht gepusht sind oder noch keinen PR haben, mach mit Schritt 3 weiter.
- Falls schon ein PR für den Branch existiert, öffne keinen neuen, sondern nutze den bestehenden.
- Falls `gh` nicht installiert oder nicht eingeloggt ist (`gh auth status`): Pushe trotzdem, zeig mir den Link `https://github.com/tilllo25/snake-game/compare/main...<branch>` und sag mir, dass ich den PR auf GitHub selbst anlegen und mergen muss. Danach auf mein Signal hin auf `main` wechseln und `git pull`.
- Merge niemals ohne mein ausdrückliches OK in Schritt 5.
