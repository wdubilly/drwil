# Preuve de clôture — accord-sans-affaiblissement

**Clos le** : 2026-12-30
**Commit vérifié** : `bff1dd786f` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:64cc4355b23f8c5f`, acceptés par l'humain au lancement le 2026-12-30

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Un contrôle dit « rien n'est affaibli » ou nomme chaque affaiblissement : test de contrat retiré, sauté ou à moins d'assertions, seuil baissé, contrôle retiré ou à chemins réduits, contrat retiré, preuve automatique devenue manuelle, étape de CI retirée ou rendue facultative ; une lecture impossible compte comme un affaiblissement | `QUA-364` | `tests-qua-364` | — |
| Sans affaiblissement et avec l'accord du relecteur, un contrat modifié, un élargissement lié au problème et un détour passent sans attendre l'humain ; sinon l'humain est demandé comme aujourd'hui | `QUA-365` | `tests-qua-365` | — |
| L'accord du relecteur porte sur le diff exact qu'il a lu : un octet changé ensuite le fait tomber | `QUA-366` | `tests-qua-366` | — |
| L'entrée du journal dit chaque accord donné sans l'humain et sur quel fait | `QUA-367` | `tests-qua-367` | — |
| La CI rejoue le contrôle avec les règles de la branche principale : une PR ne peut pas l'assouplir pour elle-même | `QUA-113` | `tests-qua-113` | — |
