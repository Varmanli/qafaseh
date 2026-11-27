# تطبیق داده‌ها

| Entity | Source | Imported | Hash match | Failed |
|---|---:|---:|---|---:|
| lineages | 4 | 4 | PASS | 0 |
| characters | 15 | 15 | PASS | 0 |
| stories | 3 | 3 | PASS | 0 |
| story_sections | 15 | 15 | PASS | 0 |
| verses | 0 | 0 | PASS | 0 |
| story_characters | 5 | 5 | PASS | 0 |
| story_scenes | 0 | 0 | PASS | 0 |
| character_relations | 17 | 17 | PASS | 0 |
| relationships | 2 | 2 | PASS | 0 |
| media | 31 | 31 | PASS | 0 |
| contact_messages | 1 | 1 | PASS | 0 |
| site_settings | 1 | 1 | PASS | 0 |
| home_hero_slides | 0 | 0 | PASS | 0 |
| page_views | 103 | 103 | PASS | 0 |

منبع ماشین‌خوان reconciliation.json است. Rowهای اضافی QA/analytics مقصد در hash منبع وارد نمی‌شوند؛ همه IDهای منبع باید حاضر باشند. content و HTML خام، ترتیب بخش‌ها و همه ستون‌های source در hash بررسی می‌شوند. صفر conflict و صفر failed ثبت شده‌اند. نتیجه مجدد پس از CRUD در migration-dry-run.json قابل بررسی است.
