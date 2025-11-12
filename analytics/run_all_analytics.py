"""
Master script to run all analytics and copy outputs to public folder
"""
import os
import shutil
import sys
from pathlib import Path

# Add scripts directory to path
sys.path.insert(0, str(Path(__file__).parent / 'scripts'))

def ensure_directories():
    """Create necessary directories and clear old output files"""
    Path('data').mkdir(exist_ok=True)
    Path('output').mkdir(exist_ok=True)
    Path('../public/analytics').mkdir(parents=True, exist_ok=True)
    
    # Clear existing JSON files in output directory to prevent stale data issues
    for file in Path('output').glob('*.json'):
        file.unlink()
    print("✓ Directories verified and old output cleared")

def check_data_files():
    """Verify CSV files exist"""
    ice_file = Path('data/ICE_v2.csv')
    ev_file = Path('data/EV_v2.csv')
    
    if not ice_file.exists():
        print(f"❌ ERROR: {ice_file} not found!")
        print("   Place your CSV files in the analytics/data/ directory")
        return False
    
    if not ev_file.exists():
        print(f"❌ ERROR: {ev_file} not found!")
        print("   Place your CSV files in the analytics/data/ directory")
        return False
    
    print(f"✓ Found ICE data: {ice_file}")
    print(f"✓ Found EV data: {ev_file}")
    return True

def run_analytics_scripts():
    """Import and run all analytics scripts"""
    print("\n" + "="*60)
    print("RUNNING ANALYTICS SCRIPTS")
    print("="*60 + "\n")
    
    scripts = [
        ('overview_analytics', 'Overview Tab'),
        ('carbon_emissions_analytics', 'Carbon Emissions Tab'),
        ('route_analysis_analytics', 'Route Analysis Tab'),
        ('energy_analysis_analytics', 'Energy Analysis Tab'),
        ('optimization_findings_analytics', 'Optimization Findings Tab'),
        ('machine_learning', 'Machine Learning Models'),
    ]
    
    for script_name, description in scripts:
        try:
            print(f"\n📊 Generating {description}...")
            module = __import__(script_name)
            if hasattr(module, 'generate'):
                module.generate()
            print(f"   ✓ {script_name}.json created")
        except Exception as e:
            print(f"   ❌ Error in {script_name}: {str(e)}")
            continue

def copy_to_public():
    """Copy all JSON files from output/ to public/analytics/"""
    print("\n" + "="*60)
    print("COPYING FILES TO PUBLIC FOLDER")
    print("="*60 + "\n")
    
    output_dir = Path('output')
    public_dir = Path('../public/analytics')
    
    json_files = list(output_dir.glob('*.json'))
    
    if not json_files:
        print("⚠️  No JSON files found in output/")
        return
    
    for json_file in json_files:
        dest = public_dir / json_file.name
        shutil.copy2(json_file, dest)
        print(f"✓ Copied {json_file.name} → public/analytics/")
    
    print(f"\n✅ Successfully copied {len(json_files)} files")

def print_summary():
    """Print summary of generated files"""
    print("\n" + "="*60)
    print("SUMMARY")
    print("="*60 + "\n")
    
    public_dir = Path('../public/analytics')
    json_files = sorted(public_dir.glob('*.json'))
    
    print("📁 Files ready for dashboard:\n")
    for file in json_files:
        size_kb = file.stat().st_size / 1024
        print(f"   • {file.name:<40} ({size_kb:.1f} KB)")
    
    print(f"\n🎉 Total: {len(json_files)} analytics files generated")
    print("\n💡 Your dashboard will fetch these files from /analytics/*.json")
    print("   No backend or database needed!")

def main():
    print("\n" + "="*60)
    print("MOBER ANALYTICS PIPELINE")
    print("="*60 + "\n")
    
    # Step 1: Setup
    ensure_directories()
    
    # Step 2: Check data
    if not check_data_files():
        print("\n❌ Setup incomplete. Please add CSV files and try again.")
        return
    
    # Step 3: Run analytics
    run_analytics_scripts()
    
    # Step 4: Copy to public
    copy_to_public()
    
    # Step 5: Summary
    print_summary()
    
    print("\n✨ Analytics pipeline completed successfully!\n")

if __name__ == "__main__":
    main()
