"""add daily card (card of the day) to users

Revision ID: 008
Revises: 007
Create Date: 2026-07-03
"""
from alembic import op
import sqlalchemy as sa

revision = '008'
down_revision = '007'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('users', sa.Column('daily_card_date', sa.String(), nullable=True))
    op.add_column('users', sa.Column('daily_card_name', sa.String(), nullable=True))


def downgrade():
    op.drop_column('users', 'daily_card_name')
    op.drop_column('users', 'daily_card_date')
