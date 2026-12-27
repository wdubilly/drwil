# Preuve de clôture — limites-classees-par-lien

**Clos le** : 2026-12-27
**Commit vérifié** : `a2b0d3baa5` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:fdf464aec552bb94`, acceptés par l'humain au lancement le 2026-12-27

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Le hook du sondage drwil-limite (.claude/hooks/limit-poll.mjs, et sous Copilot CLI, Gemini CLI, Codex et Cursor par .claude/hooks/portable-polls.mjs) refuse avant affichage une question sans catégorie lisible — « bloquant », « lié » ou « périphérique » (« blocking », « related », « peripheral »), suivie du fait qui la fonde — et lit la catégorie dans le texte de la question (sous Copilot CLI, dans la description du champ) ; les deux réponses restent « Traiter maintenant » et « Noter en intention », sans recommandation ni réponse par défaut, quelle que soit la catégorie | `QUA-358` | `tests-qua-358` | — |
| La catégorie lue est enregistrée dans l'état avec la réponse de l'humain (limits: [{ intent, choice, category }]), listée par le contexte de BUILD, et un état antérieur sans catégorie reste valide | `QUA-359` | `tests-qua-359` | — |
| À la clôture, node .githooks/close.mjs mesure le bloc scope de la fiche à son lancement (sa version à la base de fusion de la branche) et au moment de la clôture, et écrit dans l'entrée du journal du chantier le nombre et la liste des chemins ajoutés, avec, pour chaque limite enregistrée, sa catégorie et la réponse de l'humain ; --check l'annonce sans rien écrire ; aucun seuil, jamais un refus | `QUA-360` | `tests-qua-360` | — |
| Le sondage reste la seule décision de l'humain, une question par limite, à exactement deux réponses | `QUA-253` | `tests-qua-253` | — |
| Les consignes de conduite (AGENTS.md, docs/ia-first/8-conduct-rules.md) et le rappel de BUILD disent les trois catégories, leur critère et que la décision reste humaine | `QUA-253` | `tests-qua-253` | — |
