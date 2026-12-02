# Backup step
Backup step needs to be completely reworked. Every button needs to be displayed in a table, with an icon, and an explanation visible next to it. It's probably best to create a DRY system. The save and copy dictionary buttons need to be in the dictionary interface as well.

The section has to be per type of copy. Here is the text. N needs to be the correct number, and ICON the correct icon.

### JSON
Back up all your N folders, N translations to one file. You save your work with the ICON icon in the sidebar. Click ICON to load the file into this system.
Save | DESCRIPTION

### TSV
Save translation as TSV | DESCRIPTION
Save original as TSV | DESCRIPTION
Save all as TSV | DESCRIPTION
Save LANG glossary as TSV | DESCRIPTION
Save LANG dictionary as TSV | DESCRIPTION

### Spreadsheet
## keep google drive and google sheet instructions as they are, but make those instructions collapsed by default
Copy translation to spreadsheet | DESCRIPTION
Copy original to spreadsheet | DESCRIPTION
Copy all to spreadsheet | DESCRIPTION
Copy LANG glossary to spreadsheet | DESCRIPTION
Copy LANG dictionary to spreadsheet | DESCRIPTION

## automatic backup
create a placeholder, collapsed by default, with instructions for a sign in, google cloud api key etc for automatically creating spreadsheets of the translations and dictionaries, as well as google docs with finished translations

# Google Sheet Referneces
Google sheet should only be referenced in its own topic, in other places spreadsheet and tsv should be changed as applied. Make this a separate cleanup step.

# Sentence-by-sentence
- A toggle buttons that shows all/show only sentences with comments
- A filter button so that i can search for characters, and if they appear (strip diacritics) in any language display that sentence

# Dictionary
There needs to be referenced words, so that i can see the same entry when clicking manifest or manifests, or if i link reflect with clearly-reflected i will see reflect. so i should be able to type the word it links to, and click if it exists or create.

# Footer
The footer menu should never be higher up than the bottom of the screen.

# Save Load
There should be no save or load, but instead export and import. Export should have the option to check which folders, translations and dictionaries, to export. Import should import everything, but also resolve conflicts. For translations, each differing sentence should be asked about, being able to choose which one to use (where empty by default is not selected). For dictionaries, each new row of translations are simply added to the bottom.
