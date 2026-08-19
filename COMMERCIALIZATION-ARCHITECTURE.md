# Commercial ERP Architecture

The project is being separated into a reusable ERP Core and a per-factory configuration/data layer.

## Core
- ERP modules and business workflows
- Smart Entry and voice normalization
- Pricing engine implementation
- Financial calculations
- Backup/reset mechanics

## Factory Config
- Factory identity and public profile
- Pricing defaults and commercial policies
- Expense categories
- Users/roles seed
- Production lines and printing presses
- AI sales persona

## Tenant isolation
Every deployment has an `ERP_FACTORY_ID`. Firestore state is stored at `erp_data/{factoryId}/global_state`, while backup documents live at `config_backups/{factoryId}/{filename}`.

## Deployment rule
Never copy production Firebase credentials, backups, or real customer data into a commercial template. Configure them through deployment secrets/environment variables.
